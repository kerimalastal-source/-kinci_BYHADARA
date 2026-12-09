import { t, tRaw, getLocale } from "../i18n";
import { EDITOR_NAME, EDITORIAL_UPDATED } from "../data/editorial";
import { formatDate } from "./laws";

interface PolicySection {
  title: string;
  paragraphs: string[];
  items: string[];
  after?: string | string[];
}

const SITE_EMAIL = "info@byhadara.com";
const CHECK =
  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 5 5 9-10"/></svg>';

/** Editorial policy (owner 2026-12-09): who supervises the content, its sources, how it is checked and dated. */
export function renderEditorial(el: HTMLElement): void {
  const sections = tRaw<PolicySection[]>("editorial.sections");
  const editor = EDITOR_NAME[getLocale()];
  const fill = (text: string) =>
    text
      .replace("{editor}", `<strong>${editor}</strong>`)
      .replace(SITE_EMAIL, `<a href="mailto:${SITE_EMAIL}" dir="ltr">${SITE_EMAIL}</a>`)
      .replace("+90 532 139 25 23", '<span dir="ltr">+90 532 139 25 23</span>');

  el.innerHTML = `
    <section class="page-hero policy-hero">
      <div class="container">
        <p class="eyebrow eyebrow--on-dark">${t("editorial.heroEyebrow")}</p>
        <h1>${t("editorial.heroTitle")}</h1>
        <p class="page-hero__subtitle">${t("editorial.heroSubtitle")}</p>
        <p class="policy-updated">${t("editorial.updated", { date: `<time datetime="${EDITORIAL_UPDATED}">${formatDate(EDITORIAL_UPDATED)}</time>` })}</p>
      </div>
    </section>

    <section class="section policy">
      <div class="container policy__layout">
        <nav class="policy__toc" aria-label="${t("editorial.tocTitle")}">
          <div class="editor-card">
            <p class="editor-card__label">${t("editorial.editorCardLabel")}</p>
            <p class="editor-card__name">${editor}</p>
            <p class="editor-card__role">${t("editorial.editorRole")}</p>
            <p class="editor-card__text">${t("editorial.editorCardText")}</p>
          </div>
          <p class="policy__toc-title">${t("editorial.tocTitle")}</p>
          <ol>
            ${sections.map((s, i) => `<li><a href="#editorial-${i + 1}">${s.title}</a></li>`).join("")}
          </ol>
        </nav>

        <div class="policy__body">
          ${sections
            .map(
              (s, i) => `
          <section class="policy__section" id="editorial-${i + 1}">
            <h2><span class="policy__num" dir="ltr">${i + 1}</span>${s.title}</h2>
            ${s.paragraphs.map((p) => `<p>${fill(p)}</p>`).join("")}
            ${s.items.length ? `<ul class="policy__list">${s.items.map((item) => `<li>${CHECK}<span>${fill(item)}</span></li>`).join("")}</ul>` : ""}
            ${[s.after ?? []].flat().map((p) => `<p>${fill(p)}</p>`).join("")}
          </section>`
            )
            .join("")}
        </div>
      </div>
    </section>
  `;
}
