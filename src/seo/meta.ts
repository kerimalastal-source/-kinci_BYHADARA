// DOM-free page metadata (title, description, canonical, hreflang, Open Graph, JSON-LD).
// Used by the browser on every navigation and by the build step that prerenders each page's <head>.
import { lookup, locales, defaultLocale, rtlLocales, type Locale } from "../i18n/dictionaries";
import { localizePath, routePath, consultancyPath, CONSULTANCY_PAGES, type Route } from "./routes";
import { projects, type Project } from "../data/projects";
import { blogPosts } from "../data/blog";
import { placeKey } from "../utils/place";
import { CONSULTANCY_PAGE_IMAGES } from "../data/consultancy";
import { SOCIAL_LINKS } from "../data/social";
import { LAWS_PAGE_LIVE, lawPath, lawUpdates, sortedLawUpdates, visibleLawItems } from "../data/laws";
import { RESALE_LIVE } from "../data/resale";
import { EDITOR_NAME, EDITORIAL_PATH } from "../data/editorial";

/** The live address: hadararealestate.com redirects here (308), so canonical/hreflang/sitemap URLs use www. */
export const DEFAULT_SITE_URL = "https://www.hadararealestate.com";

const OG_LOCALES: Record<Locale, string> = { en: "en_US", ar: "ar_AR", fa: "fa_IR", fr: "fr_FR", ru: "ru_RU", de: "de_DE" };

const CONTACT = {
  telephone: "+90 532 139 25 23",
  email: "info@byhadara.com",
  address: {
    "@type": "PostalAddress",
    streetAddress: "Gökevler Mah., 529. Sokak No: 4, Kat: 2",
    addressLocality: "Beylikdüzü",
    addressRegion: "Istanbul",
    addressCountry: "TR"
  }
};

export interface PageMeta {
  locale: Locale;
  title: string;
  description: string;
  canonical: string;
  alternates: { hreflang: string; href: string }[];
  image: string;
  imageAlt: string;
  ogType: "website" | "article";
  noindex: boolean;
  jsonLd: Record<string, unknown>[];
}

type JsonLd = Record<string, unknown>;

/** Static page keys under "seo.*" in the dictionaries. */
const PAGE_KEYS: Partial<Record<Route["name"], string>> = {
  home: "home",
  projects: "projects",
  about: "about",
  citizenship: "citizenship",
  consultancy: "consultancy",
  faq: "faq",
  privacy: "privacy",
  "editorial-policy": "editorial",
  laws: "laws",
  "buyers-guide": "guide",
  links: "links",
  compare: "compare",
  blog: "blog",
  "property-request": "propertyRequest",
  "video-tour": "videoTour",
  contact: "contact",
  resale: "resale",
  "resale-listing": "resale",
  login: "login",
  register: "register",
  account: "account",
  "account-new-listing": "account",
  "account-edit-listing": "account",
  admin: "admin",
  "admin-listing": "admin",
  "admin-bookings": "admin",
  "admin-inquiries": "admin",
  "admin-listings": "admin",
  "admin-stats": "admin",
  "admin-customers": "admin",
  "admin-pipeline": "admin",
  "admin-ads": "admin",
  "admin-chats": "admin",
  "not-found": "notFound"
};

const NOINDEX: Route["name"][] = [
  "links",
  "compare",
  "login",
  "register",
  "account",
  "account-new-listing",
  "account-edit-listing",
  "admin",
  "admin-listing",
  "admin-bookings",
  "admin-inquiries",
  "admin-listings",
  "admin-stats",
  "admin-customers",
  "admin-pipeline",
  "admin-ads",
  "admin-chats",
  "not-found"
];

/** Routes that are prerendered and listed in the sitemap, per locale. */
export function indexableRoutes(): Route[] {
  return [
    { name: "home" },
    { name: "projects" },
    ...projects.map((p) => ({ name: "project", slug: p.slug }) as Route),
    { name: "about" },
    { name: "citizenship" },
    ...CONSULTANCY_PAGES.map((page) => ({ name: "consultancy", page }) as Route),
    { name: "faq" },
    { name: "blog" },
    ...blogPosts.map((p) => ({ name: "blog-post", slug: p.slug }) as Route),
    { name: "property-request" },
    { name: "video-tour" },
    { name: "contact" },
    ...(RESALE_LIVE ? [{ name: "resale" } as Route] : []),
    { name: "privacy" },
    { name: "editorial-policy" },
    { name: "buyers-guide" },
    ...(LAWS_PAGE_LIVE ? [{ name: "laws" } as Route, ...liveLawUpdates().map((u) => ({ name: "law", id: u.id }) as Route)] : [])
  ];
}

/** Approved legal updates with an official source: each one has its own indexable page. */
export function liveLawUpdates() {
  return sortedLawUpdates(visibleLawItems(lawUpdates, false));
}

/** What the page sells, in the search title ("Apartments for Sale in Beylikdüzü"), read from the project's own data. */
function projectSeoKind(project: (typeof projects)[number]): string {
  const has = (key: string) => project.stats.some((s) => s.labelKey === key);
  const kinds = new Set((project.residences ?? []).map((r) => r.kind));
  if (project.soldOut) return "completed";
  if (project.slug.includes("villa")) return "villa"; // a single private villa (marmara-haven-villa)
  // Mixed projects (apartments plus a few villas, like vadi-panorama) are titled by their apartments.
  if ((kinds.has("villa") || has("villas")) && !kinds.has("apartment") && !has("apartments")) return "villas";
  if (kinds.has("office") || has("homeOffices")) return "homeOffices";
  if (has("shops")) return "apartmentsShops";
  return "apartments";
}

/** "Title | HADARA Real Estate" while it fits in a search result (~65 characters), then "| HADARA", then the title alone. */
function withBrand(title: string, brand: string): string {
  const full = `${title} | ${brand}`;
  if (full.length <= 65) return full;
  const short = `${title} | HADARA`;
  return short.length <= 65 ? short : title;
}

/** "$255,000 – $876,000" / "$380,000" (+ priceFrom) as an Offer; nothing for "on-request" or no price. */
export function projectOffer(project: Project, sellerId: string): JsonLd | undefined {
  if (!project.price || project.price === "on-request") return undefined;
  const amounts = (project.price.match(/\$\s?[\d,]+/g) ?? []).map((m) => Number(m.replace(/[^\d]/g, ""))).filter((n) => n > 0);
  if (!amounts.length) return undefined;
  const base = {
    priceCurrency: "USD",
    availability: project.soldOut ? "https://schema.org/SoldOut" : "https://schema.org/InStock",
    offeredBy: { "@id": sellerId }
  };
  if (amounts.length > 1) return { "@type": "AggregateOffer", lowPrice: Math.min(...amounts), highPrice: Math.max(...amounts), ...base };
  if (project.priceFrom) return { "@type": "AggregateOffer", lowPrice: amounts[0], ...base };
  return { "@type": "Offer", price: amounts[0], ...base };
}

/** "100 – 109 m²" → min/max, "363.80 m²+" → min, "576.63 m²" → value (square metres). */
function floorSize(text: string | undefined): JsonLd | undefined {
  if (!text || !/m²/.test(text)) return undefined;
  const nums = (text.match(/\d[\d,]*(?:\.\d+)?/g) ?? []).map((n) => Number(n.replace(/,/g, ""))).filter((n) => n > 0);
  if (!nums.length) return undefined;
  const q: JsonLd = { "@type": "QuantitativeValue", unitCode: "MTK" };
  if (nums.length > 1) return { ...q, minValue: Math.min(...nums), maxValue: Math.max(...nums) };
  if (text.trim().endsWith("+")) return { ...q, minValue: nums[0] };
  return { ...q, value: nums[0] };
}

const statNumber = (project: Project, key: string): number | undefined => {
  const value = project.stats.find((s) => s.labelKey === key)?.value;
  return value && /^[\d,]+$/.test(value.trim()) ? Number(value.replace(/,/g, "")) : undefined;
};

/** Units, unit types, sizes and amenities from projects.ts, in schema.org terms. */
export function residenceFacts(project: Project, amenityName: (key: string) => string): JsonLd {
  const facts: JsonLd = {};
  if (project.slug.includes("villa")) {
    const size = floorSize(project.stats.find((s) => s.labelKey === "grossArea")?.value);
    const bedrooms = statNumber(project, "bedrooms");
    const bathrooms = statNumber(project, "bathrooms");
    if (size) facts.floorSize = size;
    if (bedrooms) facts.numberOfBedrooms = bedrooms;
    if (bathrooms) facts.numberOfBathroomsTotal = bathrooms;
  } else {
    const units = (statNumber(project, "apartments") ?? 0) + (statNumber(project, "villas") ?? 0);
    if (units) facts.numberOfAccommodationUnits = units;
    const types = (project.residences ?? [])
      .filter((r) => r.kind !== "office")
      .map((r) => {
        const bedrooms = /^(\d+)\+\d/.exec(r.layout)?.[1];
        const size = floorSize(r.gross);
        return {
          "@type": r.kind === "villa" ? "House" : "Apartment",
          name: [r.label, r.layout].filter(Boolean).join(" "),
          ...(bedrooms ? { numberOfBedrooms: Number(bedrooms) } : {}),
          ...(size ? { floorSize: size } : {})
        };
      });
    if (types.length) facts.containsPlace = types;
  }
  const amenities = (project.amenities ?? []).map((key) => amenityName(key)).filter((name) => name && !name.startsWith("projectDetail."));
  if (amenities.length) {
    facts.amenityFeature = amenities.map((name) => ({ "@type": "LocationFeatureSpecification", name, value: true }));
  }
  return facts;
}

function clip(text: string, max = 160): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  return cut.slice(0, cut.lastIndexOf(" ")).replace(/[,;:.\-–—،]+$/, "") + "…";
}

export function buildMeta(route: Route, locale: Locale, siteUrl = DEFAULT_SITE_URL): PageMeta {
  const tr = (key: string): string => String(lookup(locale, key) ?? key);
  const brand = tr("meta.siteNameFull");
  const abs = (path: string) => siteUrl + (path === "/" ? "/" : path);
  const url = (path: string, l: Locale = locale) => abs(localizePath(path, l));
  // Images self-hosted under /public are site-relative; crawlers need absolute URLs.
  const img = (src: string) => (src.startsWith("/") ? siteUrl + src : src);
  // Supervises the articles and reviews the legal updates (editorial policy page).
  const editorId = `${siteUrl}/#editor`;
  const editorPerson = (): JsonLd => ({
    "@type": "Person",
    "@id": editorId,
    name: EDITOR_NAME.en,
    alternateName: [...new Set(Object.values(EDITOR_NAME))].filter((n) => n !== EDITOR_NAME.en),
    jobTitle: tr("editorial.editorRole"),
    worksFor: { "@id": `${siteUrl}/#organization` },
    url: url(EDITORIAL_PATH)
  });

  let pageRoute = route;
  let title = "";
  let description = "";
  let image = img(projects[0].coverImage.src);
  let imageAlt = brand;
  let ogType: PageMeta["ogType"] = "website";
  const jsonLd: JsonLd[] = [];
  const crumbs: { name: string; path: string }[] = [{ name: tr("nav.home"), path: "/" }];

  const project = route.name === "project" ? projects.find((p) => p.slug === route.slug) : undefined;
  const post = route.name === "blog-post" ? blogPosts.find((p) => p.slug === route.slug) : undefined;
  const law = route.name === "law" && LAWS_PAGE_LIVE ? liveLawUpdates().find((u) => u.id === route.id) : undefined;
  if ((route.name === "project" && !project) || (route.name === "blog-post" && !post) || (route.name === "law" && !law)) {
    pageRoute = { name: "not-found" };
  }

  if (project) {
    const content = lookup(locale, `projectsData.${project.slug}`) as { name: string; tagline: string; shortDescription: string; longDescription: string };
    const district = String(lookup(locale, `places.${placeKey(project.district)}`) ?? project.district);
    const city = String(lookup(locale, `places.${placeKey(project.city)}`) ?? project.city);
    title = tr(`seo.projectTitles.${projectSeoKind(project)}`).replace("{name}", content.name).replace("{district}", district).replace("{city}", city);
    description = clip(content.shortDescription);
    image = img(project.coverImage.src);
    imageAlt = content.name;
    crumbs.push({ name: tr("nav.projects"), path: "/projects" }, { name: content.name, path: routePath(route) });
    const residence: JsonLd = {
      "@type": project.slug.includes("villa") ? "SingleFamilyResidence" : "ApartmentComplex",
      name: content.name,
      description: content.longDescription,
      url: url(routePath(route)),
      image: [project.coverImage, ...project.gallery.slice(0, 5)].map((g) => img(g.src)),
      address: {
        "@type": "PostalAddress",
        addressLocality: project.mapDistrict ?? project.district,
        addressRegion: project.city,
        addressCountry: "TR"
      },
      containedInPlace: { "@type": "City", name: project.city },
      ...residenceFacts(project, (key) => tr(`projectDetail.amenities.${key}`))
    };
    const offer = projectOffer(project, `${siteUrl}/#organization`);
    // The page is the listing; the residence is what it is about. Facts come from projects.ts only.
    jsonLd.push({
      "@context": "https://schema.org",
      "@type": "RealEstateListing",
      name: content.name,
      url: url(routePath(route)),
      inLanguage: locale,
      dateModified: project.updated,
      lastReviewed: project.updated,
      mainEntity: residence,
      ...(offer ? { offers: offer } : {})
    });
  } else if (post) {
    const content = lookup(locale, `blogData.${post.slug}`) as { category: string; title: string; excerpt: string; body: string[]; summary?: string[] };
    title = content.title;
    description = clip(content.excerpt);
    image = img(post.coverImage.src);
    imageAlt = content.title;
    ogType = "article";
    crumbs.push({ name: tr("nav.blog"), path: "/blog" }, { name: content.title, path: routePath(route) });
    jsonLd.push({
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      headline: content.title,
      description: content.excerpt,
      articleSection: content.category,
      image: img(post.coverImage.src),
      inLanguage: locale,
      datePublished: post.published,
      dateModified: post.updated ?? post.published,
      wordCount: content.body.join(" ").split(/\s+/).filter(Boolean).length,
      url: url(routePath(route)),
      mainEntityOfPage: url(routePath(route)),
      ...(post.sources?.length
        ? { citation: post.sources.map((src) => ({ "@type": "CreativeWork", name: src.title, url: src.url })) }
        : {}),
      ...(content.summary?.length ? { abstract: content.summary.join(" ") } : {}),
      editor: editorPerson(),
      author: { "@id": `${siteUrl}/#organization` },
      publisher: { "@id": `${siteUrl}/#organization` }
    });
  } else if (law) {
    const content = lookup(locale, `lawsData.updates.${law.id}`) as { title: string; summary: string };
    title = tr("seo.lawTitle").replace("{title}", content.title);
    description = clip(content.summary);
    imageAlt = content.title;
    ogType = "article";
    crumbs.push({ name: tr("nav.laws"), path: "/property-laws" }, { name: content.title, path: lawPath(law.id) });
    jsonLd.push({
      "@context": "https://schema.org",
      "@type": "NewsArticle",
      headline: content.title.slice(0, 110),
      description: content.summary,
      articleSection: tr(`laws.topics.${law.topic}`),
      image,
      inLanguage: locale,
      datePublished: law.decided,
      dateModified: law.checked > law.decided ? law.checked : law.decided,
      url: url(lawPath(law.id)),
      mainEntityOfPage: url(lawPath(law.id)),
      isBasedOn: law.sources.map((s) => s.url),
      editor: editorPerson(),
      author: { "@id": `${siteUrl}/#organization` },
      publisher: { "@id": `${siteUrl}/#organization` }
    });
  } else {
    const subPage = pageRoute.name === "consultancy" && pageRoute.page !== "overview" ? pageRoute.page : null;
    const key = subPage ? `consultancyPages.${subPage}` : (PAGE_KEYS[pageRoute.name] ?? "notFound");
    title = tr(`seo.${key}.title`);
    description = tr(`seo.${key}.description`);
    // Inner engineering pages sit under the section overview: Home › Engineering › Services.
    if (subPage) crumbs.push({ name: tr("seo.consultancy.title"), path: consultancyPath() });
    if (pageRoute.name !== "home" && pageRoute.name !== "not-found") {
      crumbs.push({ name: title, path: routePath(pageRoute) });
    }
  }

  if (pageRoute.name === "home") {
    jsonLd.push({
      "@context": "https://schema.org",
      "@type": "WebSite",
      "@id": `${siteUrl}/#website`,
      name: brand,
      url: url("/"),
      inLanguage: locale,
      publisher: { "@id": `${siteUrl}/#organization` }
    });
  }

  if (pageRoute.name === "projects") {
    jsonLd.push({
      "@context": "https://schema.org",
      "@type": "ItemList",
      itemListElement: projects.map((p, i) => ({
        "@type": "ListItem",
        position: i + 1,
        url: url(`/projects/${p.slug}`),
        name: (lookup(locale, `projectsData.${p.slug}`) as { name: string }).name
      }))
    });
  }

  if (pageRoute.name === "editorial-policy") {
    jsonLd.push({ "@context": "https://schema.org", ...editorPerson() });
  }

  if (pageRoute.name === "faq") {
    const categories = lookup(locale, "faq.categories") as { items: { q: string; a: string }[] }[];
    jsonLd.push({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: categories.flatMap((c) =>
        c.items.map((item) => ({
          "@type": "Question",
          name: item.q,
          acceptedAnswer: { "@type": "Answer", text: item.a }
        }))
      )
    });
  }

  if (pageRoute.name === "consultancy") {
    const page = pageRoute.page;
    image = img(CONSULTANCY_PAGE_IMAGES[page].og);
    imageAlt = tr(CONSULTANCY_PAGE_IMAGES[page].altKey);
    if (page === "overview" || page === "services") {
      const services = lookup(locale, "consultancy.services") as { title: string; desc: string }[];
      // A service HADARA provides (not a separate organization).
      jsonLd.push({
        "@context": "https://schema.org",
        "@type": "Service",
        name: tr("seo.consultancy.title"),
        serviceType: services.map((s) => s.title),
        description,
        url: url(routePath(pageRoute)),
        image,
        provider: { "@id": `${siteUrl}/#organization` },
        areaServed: ["TR", "Middle East", "International"],
        hasOfferCatalog: {
          "@type": "OfferCatalog",
          name: tr("seo.consultancy.title"),
          itemListElement: services.map((s) => ({
            "@type": "Offer",
            itemOffered: { "@type": "Service", name: s.title, description: s.desc }
          }))
        }
      });
    }
    if (page === "process") {
      const faq = lookup(locale, "consultancy.faq") as { q: string; a: string }[];
      jsonLd.push({
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: faq.map((item) => ({
          "@type": "Question",
          name: item.q,
          acceptedAnswer: { "@type": "Answer", text: item.a }
        }))
      });
    }
  }

  if (pageRoute.name === "video-tour") {
    image = img("/images/projects/diamond-marin/living-room.jpg");
    imageAlt = title;
    const faq = lookup(locale, "videoTour.faq") as { q: string; a: string }[];
    jsonLd.push(
      {
        "@context": "https://schema.org",
        "@type": "Service",
        name: title,
        description,
        url: url(routePath(pageRoute)),
        image,
        provider: { "@id": `${siteUrl}/#organization` },
        areaServed: "International",
        availableLanguage: ["ar", "en", "tr"],
        hoursAvailable: {
          "@type": "OpeningHoursSpecification",
          dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
          opens: "09:00",
          closes: "19:00"
        },
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" }
      },
      {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: faq.map((item) => ({
          "@type": "Question",
          name: item.q,
          acceptedAnswer: { "@type": "Answer", text: item.a }
        }))
      }
    );
  }

  jsonLd.push({
    "@context": "https://schema.org",
    "@type": "RealEstateAgent",
    "@id": `${siteUrl}/#organization`,
    name: brand,
    legalName: "HADARA Investment İnşaat Sanayi ve Ticaret A.Ş.",
    alternateName: ["HADARA", "HADARA Real Estate", "حضارة العقارية"],
    url: url("/"),
    logo: `${siteUrl}/favicon-512.png`,
    image: img(projects[0].coverImage.src),
    foundingDate: "2014",
    areaServed: "Istanbul, Türkiye",
    openingHours: "Mo-Su 09:00-18:00",
    sameAs: SOCIAL_LINKS.map((s) => s.url),
    ...CONTACT
  });

  if (crumbs.length > 1) {
    jsonLd.push({
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: url(c.path) }))
    });
  }

  const path = routePath(pageRoute.name === "not-found" ? route : pageRoute);
  const noindex =
    NOINDEX.includes(pageRoute.name) ||
    (pageRoute.name === "laws" && !LAWS_PAGE_LIVE) ||
    ((pageRoute.name === "resale" || pageRoute.name === "resale-listing") && !RESALE_LIVE);

  return {
    locale,
    title: pageRoute.name === "home" ? title : withBrand(title, brand),
    description,
    canonical: url(path),
    alternates: noindex
      ? []
      : [
          ...locales.map((l) => ({ hreflang: l, href: url(path, l) })),
          { hreflang: "x-default", href: url(path, defaultLocale) }
        ],
    image,
    imageAlt,
    ogType,
    noindex,
    jsonLd
  };
}

function esc(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** The <head> tags for a page (everything except <title>), each marked data-seo so they can be swapped on navigation. */
export function renderHeadTags(meta: PageMeta): string {
  const tag = (html: string) => html.replace(/^<(\w+)/, "<$1 data-seo");
  const metaName = (name: string, content: string) => tag(`<meta name="${name}" content="${esc(content)}">`);
  const metaProp = (property: string, content: string) => tag(`<meta property="${property}" content="${esc(content)}">`);

  return [
    metaName("description", meta.description),
    metaName("robots", meta.noindex ? "noindex, nofollow" : "index, follow, max-image-preview:large"),
    ...(meta.noindex ? [] : [tag(`<link rel="canonical" href="${esc(meta.canonical)}">`)]),
    ...meta.alternates.map((a) => tag(`<link rel="alternate" hreflang="${a.hreflang}" href="${esc(a.href)}">`)),
    metaProp("og:type", meta.ogType),
    metaProp("og:site_name", String(lookup(meta.locale, "meta.siteNameFull"))),
    metaProp("og:title", meta.title),
    metaProp("og:description", meta.description),
    metaProp("og:url", meta.canonical),
    metaProp("og:image", meta.image),
    metaProp("og:image:alt", meta.imageAlt),
    metaProp("og:locale", OG_LOCALES[meta.locale]),
    ...locales.filter((l) => l !== meta.locale).map((l) => metaProp("og:locale:alternate", OG_LOCALES[l])),
    metaName("twitter:card", "summary_large_image"),
    metaName("twitter:title", meta.title),
    metaName("twitter:description", meta.description),
    metaName("twitter:image", meta.image),
    ...meta.jsonLd.map((data) => tag(`<script type="application/ld+json">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`))
  ].join("\n    ");
}

export function isRtlLocale(locale: Locale): boolean {
  return rtlLocales.includes(locale);
}
