import { t } from "../../i18n";
import { finishMfaEnroll, mfaEnabled, startMfaEnroll } from "../../auth/session";
import { escapeHtml } from "../../utils/html";
import { toWesternDigits } from "../../utils/numbers";

/**
 * Admin home card: two-step verification for the account. Shows whether it is on; when it
 * is not, one button gives a QR code for an authenticator app and asks for its first code.
 * Once on, every sign-in asks for the code, and the database (migration 0045) refuses
 * admin rights to a session made with the password alone.
 */
export function renderMfaCard(): string {
  const on = mfaEnabled();
  return `
    <section class="admin-panel admin-panel--wide admin-social admin-mfa${on ? "" : " admin-mfa--off"}" data-mfa-card>
      <h2 class="admin-panel__title">${t("adminHome.mfa.title")}</h2>
      ${
        on
          ? `<p class="admin-mfa__state admin-mfa__state--on">✓ ${t("adminHome.mfa.on")}</p>`
          : `<p class="admin-mfa__state admin-mfa__state--off">${t("adminHome.mfa.off")}</p>
             <p class="admin-panel__hint">${t("adminHome.mfa.hint")}</p>
             <button type="button" class="btn btn--primary btn--small" data-mfa-start>${t("adminHome.mfa.start")}</button>`
      }
      <div class="admin-mfa__setup" data-mfa-setup role="status" aria-live="polite"></div>
    </section>`;
}

/**
 * supabase-js hands the QR code as "data:image/svg+xml;utf-8,<svg …>" without encoding it,
 * so a "#" in the SVG (a colour) would cut the image short: encode the SVG part.
 */
function qrSource(qr: string): string {
  const match = /^data:image\/svg\+xml;(?:charset=)?utf-8,(.*)$/s.exec(qr);
  return match ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(match[1])}` : qr;
}

export function initMfaCard(main: HTMLElement): void {
  const card = main.querySelector<HTMLElement>("[data-mfa-card]");
  const start = card?.querySelector<HTMLButtonElement>("[data-mfa-start]");
  if (!card || !start) return;
  const setup = card.querySelector<HTMLElement>("[data-mfa-setup]")!;

  start.addEventListener("click", async () => {
    start.disabled = true;
    setup.innerHTML = `<p>${t("common.loading")}</p>`;
    const result = await startMfaEnroll();
    if ("error" in result) {
      start.disabled = false;
      setup.innerHTML = `<p class="admin-mfa__error">${t("adminHome.mfa.error")}</p>`;
      return;
    }
    start.remove();
    setup.innerHTML = `
      <ol class="admin-mfa__steps">
        <li>${t("adminHome.mfa.step1")}</li>
        <li>${t("adminHome.mfa.step2")}</li>
      </ol>
      <div class="admin-mfa__qr-row">
        <img class="admin-mfa__qr" src="${escapeHtml(qrSource(result.qr))}" alt="${t("adminHome.mfa.qrAlt")}" width="180" height="180" />
        <div class="admin-mfa__secret">
          <span>${t("adminHome.mfa.secretLabel")}</span>
          <code dir="ltr">${escapeHtml(result.secret)}</code>
        </div>
      </div>
      <form class="admin-wa__row admin-mfa__form" data-mfa-form novalidate>
        <label class="admin-wa__label" for="mfa-code">${t("adminHome.mfa.step3")}</label>
        <input class="admin-wa__input" id="mfa-code" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6" dir="ltr" placeholder="123456" />
        <button type="submit" class="btn btn--primary btn--small">${t("adminHome.mfa.confirm")}</button>
      </form>
      <p class="admin-mfa__error" data-mfa-error></p>`;

    const form = setup.querySelector<HTMLFormElement>("[data-mfa-form]")!;
    const input = form.querySelector<HTMLInputElement>("#mfa-code")!;
    const button = form.querySelector<HTMLButtonElement>("button")!;
    const error = setup.querySelector<HTMLElement>("[data-mfa-error]")!;
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const code = toWesternDigits(input.value).replace(/\D/g, "");
      if (code.length !== 6) {
        error.textContent = t("auth.mfa.codeInvalid");
        return;
      }
      button.disabled = true;
      error.textContent = "";
      const done = await finishMfaEnroll(result.factorId, code);
      if (done.error) {
        button.disabled = false;
        error.textContent = t("auth.mfa.codeWrong");
        input.select();
        return;
      }
      card.classList.remove("admin-mfa--off");
      card.innerHTML = `
        <h2 class="admin-panel__title">${t("adminHome.mfa.title")}</h2>
        <p class="admin-mfa__state admin-mfa__state--on">✓ ${t("adminHome.mfa.done")}</p>`;
    });
  });
}
