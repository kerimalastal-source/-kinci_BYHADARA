import { t, link, getLocale } from "../i18n";
import { cookieSettingsLink } from "./cookieConsent";
import { renderBrand, BRAND_FULL } from "./brand";
import { CONSULTANCY_SEGMENT } from "../seo/routes";
import { SOCIAL_LINKS } from "../data/social";

export const SOCIAL_ICONS = {
  instagram: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"></rect><circle cx="12" cy="12" r="4"></circle><circle cx="17.5" cy="6.5" r="1"></circle></svg>`,
  facebook: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"></path></svg>`,
  linkedin: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"></path><rect x="2" y="9" width="4" height="12"></rect><circle cx="4" cy="4" r="2"></circle></svg>`
};

const SITE_PHONE = "+90 532 139 25 23";
const SITE_PHONE_HREF = "+905321392523";
const SITE_EMAIL = "info@byhadara.com";

// The parent group's LinkedIn page, next to "Part of BYHADARA Group" on the copyright line.
// Not the company's own profile, so it stays out of SOCIAL_LINKS.
const GROUP_NAME = "BYHADARA Group";
export const GROUP_LINKEDIN = "https://www.linkedin.com/company/146747112/";

// The sister company in BYHADARA Group, linked in the visitor's language where its site has it
// (mirror of the HADARA Real Estate line in the hospitality site's footer). rel="noopener" only, so
// the hospitality site can see where the visitor came from.
const HOSPITALITY_URL = "https://www.hadarahospitality.com";
const HOSPITALITY_LOCALES = ["ar", "fr", "ru"];
export function hospitalityHref(locale: string): string {
  return HOSPITALITY_LOCALES.includes(locale) ? `${HOSPITALITY_URL}/${locale}` : `${HOSPITALITY_URL}/`;
}

// The registered company behind the site. Kept in English in every language (owner's request, as on the hospitality site).
const LEGAL_NAME = "HADARA INVESTMENT İNŞAAT SANAYİ VE TİCARET A.Ş.";

export function renderFooter(el: HTMLElement): void {
  el.className = "site-footer";
  el.innerHTML = `
    <div class="container site-footer__inner">
      <div class="site-footer__brand">
        ${renderBrand("footer")}
        <p class="site-footer__desc">${t("footer.description")}</p>
        <p class="site-footer__sister">${t("footer.sisterLabel")} <bdi dir="ltr" lang="en" translate="no"><a href="${hospitalityHref(getLocale())}" target="_blank" rel="noopener">HADARA Hospitality</a></bdi></p>
        <div class="social-links" aria-label="${t("footer.followUs")}">
          ${SOCIAL_LINKS.map((s) => `<a href="${s.url}" target="_blank" rel="noopener" aria-label="${s.label}">${SOCIAL_ICONS[s.network]}</a>`).join("")}
        </div>
      </div>

      <div class="site-footer__col">
        <h3>${t("footer.quickLinks")}</h3>
        <ul class="footer-links">
          <li><a href="${link("/")}">${t("nav.home")}</a></li>
          <li><a href="${link("/projects")}">${t("nav.projects")}</a></li>
          <li><a href="${link("/video-tour")}">${t("videoTour.nav")}</a></li>
          <li><a href="${link(`/${CONSULTANCY_SEGMENT}`)}">${t("nav.consultancy")}</a></li>
          <li><a href="${link("/about")}">${t("nav.about")}</a></li>
          <li><a href="${link("/citizenship")}">${t("nav.citizenship")}</a></li>
          <li><a href="${link("/buyers-guide")}">${t("nav.guide")}</a></li>
          <li><a href="${link("/property-request")}">${t("nav.propertyRequest")}</a></li>
          <li><a href="${link("/blog")}">${t("nav.blog")}</a></li>
          <li><a href="${link("/faq")}">${t("nav.faq")}</a></li>
          <li><a href="${link("/contact")}">${t("nav.contact")}</a></li>
        </ul>
      </div>

      <div class="site-footer__col">
        <h3>${t("footer.getInTouch")}</h3>
        <ul class="footer-contact">
          <li>${t("contact.address")}</li>
          <li><a dir="ltr" href="tel:${SITE_PHONE_HREF}">${SITE_PHONE}</a></li>
          <li><a dir="ltr" href="mailto:${SITE_EMAIL}">${SITE_EMAIL}</a></li>
        </ul>
      </div>
    </div>
    <div class="site-footer__bottom container">
      <p class="site-footer__copyright" lang="en" dir="ltr" translate="no"><span>&copy; ${new Date().getFullYear()} ${BRAND_FULL}</span> <span class="site-footer__sep" aria-hidden="true">·</span> <span class="site-footer__company">Part of ${GROUP_NAME}</span><a class="site-footer__linkedin" href="${GROUP_LINKEDIN}" target="_blank" rel="noopener" aria-label="${t("footer.groupLinkedin")}" title="${t("footer.groupLinkedin")}">${SOCIAL_ICONS.linkedin}</a></p>
      <p>${t("footer.rights")} <span class="site-footer__sep" aria-hidden="true">·</span> <a class="site-footer__legal" href="${link("/privacy")}">${t("footer.privacy")}</a> <span class="site-footer__sep" aria-hidden="true">·</span> <a class="site-footer__legal" href="${link("/editorial-policy")}">${t("footer.editorial")}</a>${cookieSettingsLink("site-footer__legal site-footer__legal--button")}</p>
      <p class="site-footer__operator" lang="en" dir="ltr" translate="no">Operated by <span class="site-footer__company">${LEGAL_NAME}</span></p>
    </div>
  `;
}
