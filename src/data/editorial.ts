import type { Locale } from "../i18n/dictionaries";

/** The editorial policy page (owner 2026-12-09, GEO audit phase 2). */
export const EDITORIAL_PATH = "/editorial-policy";

/** When the editorial policy text last changed; shown on the page and used as its sitemap lastmod. */
export const EDITORIAL_UPDATED = "2026-12-09";

/** Supervises the articles and reviews every legal update before it is published (owner's choice 2026-12-09).
 *  The role is translated in `editorial.editorRole`. */
export const EDITOR_NAME: Record<Locale, string> = {
  en: "Kerim Emir",
  ar: "كريم الأمير",
  fa: "کریم الامیر",
  fr: "Kerim Emir",
  ru: "Керим Эмир",
  de: "Kerim Emir"
};
