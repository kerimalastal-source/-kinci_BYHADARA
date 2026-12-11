// "Calculate your payment plan" on a project page (GEO/conversion work, owner 2026-12-10: "كل شي
// عليك اعمله"). Only for projects with a confirmed paymentPlan. The visitor picks a unit type (its
// starting price) or types a price, and sees the down payment, the balance and a rough monthly
// amount (balance ÷ months). The note says plainly that it is an estimate: the real schedule,
// fees and final price are the developer's. Nothing is sent anywhere; the WhatsApp button carries
// the numbers so the team can answer at once.

import { t } from "../i18n";
import type { Project, Residence } from "../data/projects";
import { toWesternDigits } from "../utils/numbers";
import { WHATSAPP_ICON, WHATSAPP_NUMBER } from "./floatingButtons";

const money = (n: number): string => `$${Math.round(n).toLocaleString("en-US")}`;

/** The first dollar amount in a price text ("$200,000 – $420,000" → 200000), or 0. */
export function firstAmount(price: string | undefined): number {
  if (!price || price === "on-request") return 0;
  const m = price.match(/\$\s?([\d,]+)/);
  return m ? Number(m[1].replace(/,/g, "")) : 0;
}

/** The month counts a visitor can pick: one value, or steps of 6 from `months` to `monthsTo`. */
export function monthChoices(plan: NonNullable<Project["paymentPlan"]>): number[] {
  if (!plan.monthsTo) return [plan.months];
  const out: number[] = [];
  for (let m = plan.months; m < plan.monthsTo; m += 6) out.push(m);
  out.push(plan.monthsTo);
  return out;
}

/** Down payment, balance and the even monthly share of the balance. */
export function planFigures(price: number, downPercent: number, months: number) {
  const down = Math.round((price * downPercent) / 100);
  const balance = price - down;
  return { down, balance, monthly: months > 0 ? balance / months : balance };
}

type TitleOf = (r: Residence) => string;

export function renderPlanCalculator(project: Project, titleOf: TitleOf): string {
  const plan = project.paymentPlan;
  if (!plan || project.soldOut) return "";
  const units = (project.residences ?? []).filter((r) => firstAmount(r.price) > 0);
  const start = units.length ? firstAmount(units[0].price) : firstAmount(project.price);
  const months = monthChoices(plan);
  return `
    <section class="detail-block plan-calc" id="plan-calc" data-down="${plan.downPercent}">
      <h2>${t("projectDetail.calc.title")}</h2>
      <p class="plan-calc__intro">${t("projectDetail.calc.intro", { down: `<bdi dir="ltr">${plan.downPercent}%</bdi>` })}</p>
      <div class="plan-calc__card">
        <div class="plan-calc__inputs">
          ${
            units.length
              ? `<fieldset class="plan-calc__field">
            <legend>${t("projectDetail.calc.unitLabel")}</legend>
            <div class="plan-calc__chips">
              ${units
                .map(
                  (r, i) => `<button type="button" class="filter-chip${i === 0 ? " is-active" : ""}" data-calc-price="${firstAmount(r.price)}" aria-pressed="${i === 0}">
                ${r.label ? `<span lang="en" dir="ltr">${r.label}</span> ` : ""}${titleOf(r)}</button>`
                )
                .join("")}
            </div>
          </fieldset>`
              : ""
          }
          <label class="plan-calc__field">
            <span class="plan-calc__label">${t("projectDetail.calc.priceLabel")}</span>
            <span class="plan-calc__price">
              <span aria-hidden="true">$</span>
              <input type="text" inputmode="numeric" autocomplete="off" dir="ltr" data-calc-input
                value="${start ? start.toLocaleString("en-US") : ""}" placeholder="${t("projectDetail.calc.pricePlaceholder")}" />
            </span>
            ${units.length ? `<small class="plan-calc__hint">${t("projectDetail.calc.fromHint")}</small>` : ""}
          </label>
          ${
            months.length > 1
              ? `<fieldset class="plan-calc__field">
            <legend>${t("projectDetail.calc.monthsLabel")}</legend>
            <div class="plan-calc__chips">
              ${months
                .map(
                  (m, i) =>
                    `<button type="button" class="filter-chip${i === months.length - 1 ? " is-active" : ""}" data-calc-months="${m}" aria-pressed="${i === months.length - 1}"><bdi dir="ltr">${m}</bdi></button>`
                )
                .join("")}
            </div>
          </fieldset>`
              : ""
          }
        </div>
        <div class="plan-calc__result" data-calc-months-value="${months[months.length - 1]}" aria-live="polite">
          <div class="plan-calc__monthly">
            <span>${t("projectDetail.calc.monthlyLabel")}</span>
            <strong dir="ltr" data-calc-out="monthly">—</strong>
            <small data-calc-out="months-text"></small>
          </div>
          <dl class="plan-calc__rows">
            <div><dt>${t("projectDetail.calc.downLabel", { down: `<bdi dir="ltr">${plan.downPercent}%</bdi>` })}</dt><dd dir="ltr" data-calc-out="down">—</dd></div>
            <div><dt>${t("projectDetail.calc.balanceLabel")}</dt><dd dir="ltr" data-calc-out="balance">—</dd></div>
          </dl>
          <a class="btn btn--whatsapp btn--block" data-calc-whatsapp href="https://wa.me/${WHATSAPP_NUMBER}" target="_blank" rel="noopener">${WHATSAPP_ICON}${t("projectDetail.calc.whatsapp")}</a>
        </div>
      </div>
      <p class="price-note">${t("projectDetail.calc.note")}</p>
    </section>`;
}

export function initPlanCalculator(root: HTMLElement, project: Project, name: string): void {
  const box = root.querySelector<HTMLElement>("#plan-calc");
  if (!box || !project.paymentPlan) return;
  const downPercent = project.paymentPlan.downPercent;
  const input = box.querySelector<HTMLInputElement>("[data-calc-input]")!;
  const result = box.querySelector<HTMLElement>(".plan-calc__result")!;
  const out = (key: string) => box.querySelector<HTMLElement>(`[data-calc-out="${key}"]`)!;
  const whatsapp = box.querySelector<HTMLAnchorElement>("[data-calc-whatsapp]")!;
  let months = Number(result.dataset.calcMonthsValue);

  const readPrice = (): number => Number(toWesternDigits(input.value).replace(/[^\d]/g, "")) || 0;

  const update = () => {
    const price = readPrice();
    out("months-text").textContent = t("projectDetail.calc.monthsText", { months: String(months) });
    if (!price) {
      out("monthly").textContent = "—";
      out("down").textContent = "—";
      out("balance").textContent = "—";
      whatsapp.href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(t("projectDetail.calc.whatsappEmpty", { name }))}`;
      return;
    }
    const f = planFigures(price, downPercent, months);
    out("monthly").textContent = money(f.monthly);
    out("down").textContent = money(f.down);
    out("balance").textContent = money(f.balance);
    const text = t("projectDetail.calc.whatsappMessage", {
      name,
      price: money(price),
      down: money(f.down),
      months: String(months),
      monthly: money(f.monthly)
    });
    whatsapp.href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
  };

  const choose = (selector: string, btn: HTMLElement) => {
    box.querySelectorAll<HTMLElement>(selector).forEach((b) => {
      const on = b === btn;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-pressed", String(on));
    });
  };

  box.addEventListener("click", (e) => {
    const target = e.target as HTMLElement;
    const unit = target.closest<HTMLElement>("[data-calc-price]");
    if (unit) {
      choose("[data-calc-price]", unit);
      input.value = Number(unit.dataset.calcPrice).toLocaleString("en-US");
      update();
      return;
    }
    const m = target.closest<HTMLElement>("[data-calc-months]");
    if (m) {
      choose("[data-calc-months]", m);
      months = Number(m.dataset.calcMonths);
      update();
    }
  });

  input.addEventListener("input", () => {
    const price = readPrice();
    // Keep the digits readable while typing (300000 → 300,000) without moving the caret off the end.
    const atEnd = input.selectionStart === input.value.length;
    if (price && atEnd) input.value = price.toLocaleString("en-US");
    box.querySelectorAll<HTMLElement>("[data-calc-price]").forEach((b) => {
      const on = Number(b.dataset.calcPrice) === price;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-pressed", String(on));
    });
    update();
  });

  update();
}
