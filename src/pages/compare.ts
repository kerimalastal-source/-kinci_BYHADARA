// "Compare two projects" (/compare?projects=a,b), owner 2026-12-10. Side by side, from each project's
// own data only: place, status, timeline, price, payment plan, bedrooms, homes, developer and shared
// facilities. Reached from a project page ("Compare with another project") and from the saved list.
// Not indexed (the content is just a view of the project pages).

import { t, link, getProjectContent, placeLine } from "../i18n";
import { getProjectBySlug, getSortedProjects, planMonths, type Project } from "../data/projects";
import { projectStatusLabel } from "../components/projectCard";
import { WHATSAPP_ICON, WHATSAPP_NUMBER } from "../components/floatingButtons";
import { getFavorites } from "../components/favorites";
import { photoAttrs } from "../utils/responsiveImage";
import { priceHtml } from "../utils/price";
import { roomCounts } from "../utils/projectFacets";

const HOME_STATS = ["apartments", "villas", "homeOffices", "offices", "shops"];

/** The two projects to show: from the link, else the saved list, else the first two. */
function pick(): [Project, Project] {
  const fromUrl = (new URLSearchParams(window.location.search).get("projects") ?? "")
    .split(",")
    .map((s) => getProjectBySlug(s.trim()))
    .filter((p): p is Project => Boolean(p));
  const saved = getFavorites()
    .map((s) => getProjectBySlug(s))
    .filter((p): p is Project => Boolean(p) && !p!.soldOut);
  const rest = getSortedProjects().filter((p) => !p.soldOut);
  const list: Project[] = [];
  for (const p of [...fromUrl, ...saved, ...rest]) {
    if (!list.some((q) => q.slug === p.slug)) list.push(p);
    if (list.length === 2) break;
  }
  return [list[0], list[1]];
}

function rooms(p: Project): string {
  const counts = [...roomCounts(p)].sort((a, b) => a - b);
  return counts.length ? `<bdi dir="ltr">${counts.map((n) => `${n}+1`).join(" · ")}</bdi>` : "";
}

function homes(p: Project): string {
  return p.stats
    .filter((s) => HOME_STATS.includes(s.labelKey))
    .map((s) => `<span class="compare__stat"><bdi dir="ltr">${s.value}</bdi> ${t(`common.statLabels.${s.labelKey}`)}</span>`)
    .join("");
}

const stat = (p: Project, key: string): string => {
  const s = p.stats.find((x) => x.labelKey === key);
  return s ? `<bdi dir="ltr">${s.value}</bdi>` : "";
};

function rows(p: Project): [string, string][] {
  const price =
    p.price === "on-request" || !p.price ? t("projectDetail.priceOnRequest") : priceHtml(p.price, p.priceFrom);
  const plan = p.paymentPlan
    ? t("projectDetail.paymentPlanValue", {
        down: `<bdi dir="ltr">${p.paymentPlan.downPercent}%</bdi>`,
        months: `<bdi dir="ltr">${planMonths(p.paymentPlan)}</bdi>`
      })
    : "";
  const amenities = (p.amenities ?? []).map((a) => t(`projectDetail.amenities.${a}`));
  return [
    [t("projectDetail.locationLabel"), placeLine(p.district, p.city)],
    [t("projectDetail.statusLabel"), projectStatusLabel(p.status) + (p.soldOut ? ` · ${t("common.soldOut")}` : "")],
    [t("projectDetail.timelineLabel"), p.timeline ? `<bdi dir="ltr">${p.timeline}</bdi>` : ""],
    [t("common.statLabels.delivery"), stat(p, "delivery")],
    [t("projectDetail.priceLabel"), price],
    [t("projectDetail.paymentPlanLabel"), plan],
    [t("compare.rooms"), rooms(p)],
    [t("compare.homes"), homes(p)],
    [t("projectDetail.developerLabel"), p.developer ? `<bdi dir="ltr">${p.developer}</bdi>` : ""],
    [t("compare.amenities"), amenities.length ? `<ul class="compare__list">${amenities.map((a) => `<li>${a}</li>`).join("")}</ul>` : ""]
  ];
}

function options(selected: string, other: string): string {
  return getSortedProjects()
    .filter((p) => !p.soldOut || p.slug === selected)
    .map(
      (p) =>
        `<option value="${p.slug}"${p.slug === selected ? " selected" : ""}${p.slug === other ? " disabled" : ""}>${getProjectContent(p.slug).name}</option>`
    )
    .join("");
}

function column(p: Project, other: Project, index: number): string {
  const name = getProjectContent(p.slug).name;
  return `
      <div class="compare__head">
        <label class="compare__select">
          <span class="visually-hidden">${t("compare.choose", { n: String(index + 1) })}</span>
          <select data-compare="${index}">${options(p.slug, other.slug)}</select>
        </label>
        <a class="compare__photo" href="${link(`/projects/${p.slug}`)}">
          <img ${photoAttrs(p.coverImage, "(max-width: 640px) 45vw, 420px")} alt="${p.coverImage.alt}" width="${p.coverImage.width}" height="${p.coverImage.height}" loading="lazy" />
        </a>
        <h2 class="compare__name"><a href="${link(`/projects/${p.slug}`)}">${name}</a></h2>
      </div>`;
}

function render(el: HTMLElement, a: Project, b: Project): void {
  const ra = rows(a);
  const rb = rows(b);
  const names = [getProjectContent(a.slug).name, getProjectContent(b.slug).name];
  const whatsapp = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(t("compare.whatsappMessage", { a: names[0], b: names[1] }))}`;
  el.querySelector<HTMLElement>("#compare-table")!.innerHTML = `
    <div class="compare__row compare__row--head">
      <span class="compare__spacer" aria-hidden="true"></span>
      ${column(a, b, 0)}
      ${column(b, a, 1)}
    </div>
    ${ra
      .map(([label, va], i) => {
        const vb = rb[i][1];
        if (!va && !vb) return "";
        return `
    <div class="compare__row">
      <p class="compare__label">${label}</p>
      <div class="compare__cell">${va || `<span class="compare__none">—</span>`}</div>
      <div class="compare__cell">${vb || `<span class="compare__none">—</span>`}</div>
    </div>`;
      })
      .join("")}
    <div class="compare__row compare__row--actions">
      <span class="compare__spacer" aria-hidden="true"></span>
      <a class="btn btn--outline btn--block" href="${link(`/projects/${a.slug}`)}">${t("compare.view")}</a>
      <a class="btn btn--outline btn--block" href="${link(`/projects/${b.slug}`)}">${t("compare.view")}</a>
    </div>`;
  el.querySelector<HTMLAnchorElement>("#compare-whatsapp")!.href = whatsapp;
  el.querySelector<HTMLAnchorElement>("#compare-inquiry")!.href = `${link("/contact")}?project=${a.slug},${b.slug}`;
}

export function renderCompare(el: HTMLElement): void {
  let [a, b] = pick();
  el.innerHTML = `
    <section class="page-hero">
      <div class="container">
        <p class="eyebrow eyebrow--on-dark">${t("compare.eyebrow")}</p>
        <h1>${t("compare.title")}</h1>
        <p class="page-hero__subtitle">${t("compare.subtitle")}</p>
      </div>
    </section>
    <section class="section compare">
      <div class="container">
        <div class="compare__table" id="compare-table"></div>
        <p class="price-note">${t("compare.note")}</p>
        <div class="compare__cta">
          <a class="btn btn--whatsapp" id="compare-whatsapp" href="#" target="_blank" rel="noopener">${WHATSAPP_ICON}${t("compare.whatsapp")}</a>
          <a class="btn btn--primary" id="compare-inquiry" href="#">${t("compare.inquire")}</a>
        </div>
      </div>
    </section>`;
  render(el, a, b);

  el.querySelector("#compare-table")!.addEventListener("change", (e) => {
    const select = (e.target as HTMLElement).closest<HTMLSelectElement>("select[data-compare]");
    if (!select) return;
    const chosen = getProjectBySlug(select.value);
    if (!chosen) return;
    if (select.dataset.compare === "0") a = chosen;
    else b = chosen;
    render(el, a, b);
    try {
      const url = new URL(window.location.href);
      url.searchParams.set("projects", `${a.slug},${b.slug}`);
      history.replaceState(history.state, "", url);
    } catch {
      // Sharing the link is a convenience.
    }
  });
}
