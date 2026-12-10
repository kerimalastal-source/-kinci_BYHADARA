// DOM-free URL <-> route mapping. URLs look like "/projects/lotus-koru-2" (English)
// or "/ar/projects/lotus-koru-2" (other locales carry a prefix).
import { defaultLocale, isLocale, type Locale } from "../i18n/dictionaries";

/** URL segment of the Engineering & Architectural Consultancy section. */
export const CONSULTANCY_SEGMENT = "engineering-architecture";

/** Its pages: the overview at /engineering-architecture, the others one level below. */
export const CONSULTANCY_PAGES = ["overview", "services", "portfolio", "process", "consultation"] as const;
export type ConsultancyPage = (typeof CONSULTANCY_PAGES)[number];

const CONSULTANCY_SLUGS: Record<ConsultancyPage, string> = {
  overview: "",
  services: "services",
  portfolio: "portfolio",
  process: "how-we-work",
  consultation: "request-consultation"
};

/** Unprefixed path of a consultancy page: consultancyPath("services") -> "/engineering-architecture/services". */
export function consultancyPath(page: ConsultancyPage = "overview"): string {
  const slug = CONSULTANCY_SLUGS[page];
  return `/${CONSULTANCY_SEGMENT}${slug ? `/${slug}` : ""}`;
}

/** URL segment of the "Property Laws" page. */
export const LAWS_SEGMENT = "property-laws";

/** URL segment of the "Buyer's Guide" page. */
export const GUIDE_SEGMENT = "buyers-guide";

export type Route =
  | { name: "home" }
  | { name: "projects" }
  | { name: "project"; slug: string }
  | { name: "about" }
  | { name: "citizenship" }
  | { name: "consultancy"; page: ConsultancyPage }
  | { name: "faq" }
  | { name: "privacy" }
  | { name: "editorial-policy" }
  | { name: "laws" }
  | { name: "law"; id: string }
  | { name: "buyers-guide" }
  | { name: "links" }
  | { name: "compare" }
  | { name: "blog" }
  | { name: "blog-post"; slug: string }
  | { name: "property-request" }
  | { name: "video-tour" }
  | { name: "contact" }
  | { name: "login" }
  | { name: "register" }
  | { name: "account" }
  | { name: "account-new-listing" }
  | { name: "account-edit-listing"; id: string }
  | { name: "resale" }
  | { name: "resale-listing"; id: string }
  | { name: "admin" }
  | { name: "admin-listing"; id: string }
  | { name: "admin-bookings" }
  | { name: "admin-inquiries" }
  | { name: "admin-listings" }
  | { name: "admin-stats" }
  | { name: "admin-customers" }
  | { name: "admin-pipeline" }
  | { name: "admin-ads" }
  | { name: "admin-chats" }
  | { name: "not-found" };

/** Splits "/ar/projects" into { locale: "ar", path: "/projects" }. */
export function splitLocale(pathname: string): { locale: Locale; path: string; prefixed: boolean } {
  const parts = pathname.split("/").filter(Boolean);
  if (parts.length && isLocale(parts[0]) && parts[0] !== defaultLocale) {
    return { locale: parts[0], path: "/" + parts.slice(1).join("/"), prefixed: true };
  }
  return { locale: defaultLocale, path: "/" + parts.join("/"), prefixed: false };
}

/** Adds the locale prefix to an unprefixed path: ("/projects", "ar") -> "/ar/projects". */
export function localizePath(path: string, locale: Locale): string {
  const clean = "/" + path.split("/").filter(Boolean).join("/");
  if (locale === defaultLocale) return clean;
  return clean === "/" ? `/${locale}` : `/${locale}${clean}`;
}

export function parseRoute(path: string): Route {
  const [segment, p1, p2, p3] = path.split("/").filter(Boolean);

  if (!segment) return { name: "home" };
  if (segment === "projects" && p1) return { name: "project", slug: p1 };
  if (segment === "projects") return { name: "projects" };
  if (segment === "about") return { name: "about" };
  if (segment === "citizenship") return { name: "citizenship" };
  if (segment === CONSULTANCY_SEGMENT) {
    const page = CONSULTANCY_PAGES.find((p) => CONSULTANCY_SLUGS[p] === (p1 ?? "") && !p2);
    return page ? { name: "consultancy", page } : { name: "not-found" };
  }
  if (segment === "faq") return { name: "faq" };
  if (segment === "privacy" && !p1) return { name: "privacy" };
  if (segment === "editorial-policy" && !p1) return { name: "editorial-policy" };
  if (segment === LAWS_SEGMENT && !p1) return { name: "laws" };
  if (segment === LAWS_SEGMENT && !p2) return { name: "law", id: p1 };
  if (segment === GUIDE_SEGMENT && !p1) return { name: "buyers-guide" };
  if (segment === "links" && !p1) return { name: "links" };
  if (segment === "compare" && !p1) return { name: "compare" };
  if (segment === "blog" && p1) return { name: "blog-post", slug: p1 };
  if (segment === "blog") return { name: "blog" };
  if (segment === "property-request") return { name: "property-request" };
  if (segment === "video-tour") return { name: "video-tour" };
  if (segment === "contact") return { name: "contact" };
  if (segment === "login") return { name: "login" };
  if (segment === "register") return { name: "register" };
  if (segment === "account") {
    if (p1 === "listings" && p2 === "new") return { name: "account-new-listing" };
    if (p1 === "listings" && p2 && p3 === "edit") return { name: "account-edit-listing", id: p2 };
    return { name: "account" };
  }
  if (segment === "resale" && p1) return { name: "resale-listing", id: p1 };
  if (segment === "resale") return { name: "resale" };
  if (segment === "admin") {
    if (p1 === "listings" && p2) return { name: "admin-listing", id: p2 };
    if (p1 === "bookings") return { name: "admin-bookings" };
    if (p1 === "inquiries") return { name: "admin-inquiries" };
    if (p1 === "listings") return { name: "admin-listings" };
    if (p1 === "stats") return { name: "admin-stats" };
    if (p1 === "customers") return { name: "admin-customers" };
    if (p1 === "pipeline") return { name: "admin-pipeline" };
    if (p1 === "ads") return { name: "admin-ads" };
    if (p1 === "chats") return { name: "admin-chats" };
    return { name: "admin" };
  }
  return { name: "not-found" };
}

/** Inverse of parseRoute: the unprefixed path for a route. */
export function routePath(route: Route): string {
  switch (route.name) {
    case "home":
      return "/";
    case "project":
      return `/projects/${route.slug}`;
    case "blog-post":
      return `/blog/${route.slug}`;
    case "account-new-listing":
      return "/account/listings/new";
    case "account-edit-listing":
      return `/account/listings/${route.id}/edit`;
    case "resale-listing":
      return `/resale/${route.id}`;
    case "admin-listing":
      return `/admin/listings/${route.id}`;
    case "admin-bookings":
      return "/admin/bookings";
    case "admin-inquiries":
      return "/admin/inquiries";
    case "admin-listings":
      return "/admin/listings";
    case "admin-stats":
      return "/admin/stats";
    case "admin-customers":
      return "/admin/customers";
    case "admin-pipeline":
      return "/admin/pipeline";
    case "admin-ads":
      return "/admin/ads";
    case "admin-chats":
      return "/admin/chats";
    case "laws":
      return `/${LAWS_SEGMENT}`;
    case "law":
      return `/${LAWS_SEGMENT}/${route.id}`;
    case "buyers-guide":
      return `/${GUIDE_SEGMENT}`;
    case "consultancy":
      return consultancyPath(route.page);
    case "not-found":
      return "/404";
    default:
      return `/${route.name}`;
  }
}
