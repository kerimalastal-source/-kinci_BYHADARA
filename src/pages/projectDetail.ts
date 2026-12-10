import { t, tRaw, getProjectContent, link, placeLine, intlTag } from "../i18n";
import { blogPosts } from "../data/blog";
import { getProjectBySlug, getSortedProjects, planMonths, type Project, type Residence } from "../data/projects";
import { renderProjectCard, projectStatusLabel } from "../components/projectCard";
import { amenityIcon } from "../components/amenityIcons";
import { statIcon } from "../components/statIcons";
import { openLightbox } from "../components/lightbox";
import { initStatCounters } from "../components/statCounter";
import { initScrollReveal } from "../components/scrollReveal";
import { WHATSAPP_ICON, WHATSAPP_NUMBER } from "../components/floatingButtons";
import { favoriteButton } from "../components/favorites";
import { renderProjectMap, initProjectMap } from "../components/projectMap";
import { renderVideoTourInvite, videoTourHref, VIDEO_TOUR_ICON } from "../components/videoTourInvite";
import { renderProjectQuickForm, initProjectQuickForm } from "../components/projectQuickForm";
import { renderCatalogOffer, initCatalogOffer } from "../components/catalogRequest";
import { renderPlanCalculator, initPlanCalculator } from "../components/planCalculator";
import { renderNotFound } from "./notFound";
import { formatDate } from "./laws";
import { photoAttrs, photoSrcset, heroBackground } from "../utils/responsiveImage";
import { priceHtml } from "../utils/price";
import { reportAction } from "../utils/visitorTracker";

/** Scroll-reveal attributes; the stagger restarts every row so long grids don't lag. */
const reveal = (i: number, perRow = 4) => `data-reveal data-reveal-index="${i % perRow}"`;

/** Plain counts and areas ("78", "21,000 m²") count up; years and ranges stay as written. */
/** Values that overflow a phone's half-width stat box: long text, or a range of layouts such as "2+1 – 6.5+1". */
const isLongStat = (value: string) => value.length > 12 || (value.includes("–") && value.length > 10);
const countsUp = (value: string, labelKey: string) => labelKey !== "delivery" && /^\d[\d,.]*( m²)?$/.test(value);

/**
 * On desktop the cover takes a 2×2 block beside two images, then rows of three.
 * A last row with a single image stretches it into a panorama, so no photo sits alone.
 */
// Ad landing pages keep the top of the hero photo clear so the property shows at
// first glance; the shade only deepens behind the text at the bottom.
const LANDING_SHADE =
  "linear-gradient(180deg, rgba(15,20,18,.28) 0%, rgba(15,20,18,0) 22%, rgba(15,20,18,.08) 40%, rgba(15,20,18,.72) 66%, rgba(15,20,18,.9) 100%)";

function galleryTail(total: number): string {
  return total > 3 && (total - 3) % 3 === 1 ? " gallery-grid__item--panorama" : "";
}

/** Dated section of real construction-site photos, kept apart from the renders in the gallery. */
function renderSiteProgress(project: Project): string {
  const sp = project.siteProgress;
  if (!sp?.photos.length) return "";
  const date = new Intl.DateTimeFormat(intlTag(), { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${sp.date}-01T12:00:00Z`));
  return `
          <section class="detail-block site-progress">
            <h2>${t("projectDetail.siteProgressTitle")}</h2>
            <p class="site-progress__intro">${t("projectDetail.siteProgressIntro", { date })}</p>
            <div class="gallery-grid" id="project-site-progress">
              ${sp.photos
                .map(
                  (img, i) => `
                <button type="button" class="gallery-grid__item${i === 0 ? " gallery-grid__item--wide" : ""}${i === sp.photos.length - 1 ? galleryTail(sp.photos.length) : ""}" data-index="${i}">
                  <img ${photoAttrs(img, i === 0 ? "(max-width: 720px) 100vw, 800px" : "(max-width: 720px) 50vw, 280px")} alt="${img.alt}" width="${img.width}" height="${img.height}" loading="lazy" />
                </button>`
                )
                .join("")}
            </div>
          </section>`;
}

function residenceTitle(r: Residence): string {
  if (r.kind === "office") return t(r.layout === "open" ? "projectDetail.officeOpen" : "projectDetail.officeClosed");
  if (r.kind === "loft") return t("projectDetail.residenceLoft");
  const layout = `<span dir="ltr">${r.layout}</span>`;
  return t(r.kind === "villa" ? "projectDetail.residenceVilla" : "projectDetail.residenceApartment", { layout });
}

function renderResidences(project: Project): string {
  if (!project.residences?.length) return "";
  return `
    <section class="detail-block">
      <h2>${t("projectDetail.residencesTitle")}</h2>
      <div class="residence-grid${project.residences.length === 1 ? " residence-grid--single" : ""}${project.residences.some((r) => r.plan) ? " residence-grid--plans" : ""}">
        ${project.residences
          .map((r, i) => {
            const meta: [string, string][] = [];
            if (r.saleable) meta.push([t("projectDetail.saleableAreaLabel"), r.saleable]);
            if (r.net) meta.push([t("projectDetail.netAreaLabel"), r.net]);
            if (r.garden) meta.push([t("projectDetail.gardenLabel"), r.garden]);
            if (r.floors) meta.push([t("projectDetail.floorsLabel"), String(r.floors)]);
            if (r.planTypes) meta.push([t("projectDetail.planTypesLabel"), String(r.planTypes)]);
            return `
          <article class="residence-card${r.plan ? " residence-card--plan" : ""}" ${reveal(i, 3)}>
            ${
              r.plan
                ? `<button type="button" class="residence-card__plan" data-plan-index="${i}" aria-label="${t("projectDetail.residencePlanOpen")}">
              <img ${photoAttrs(r.plan, "(max-width: 640px) 90vw, 340px")} alt="${r.plan.alt}" width="${r.plan.width}" height="${r.plan.height}" loading="lazy" decoding="async" />
              <span class="residence-card__plan-tag">${t("projectDetail.residencePlanCaption")}</span>
            </button>`
                : ""
            }
            ${r.label ? `<p class="residence-card__eyebrow"><span lang="en" dir="ltr" translate="no">${r.label}</span></p>` : ""}
            ${r.variant ? `<p class="residence-card__eyebrow">${t("projectDetail.residenceVariant", { variant: r.variant })}</p>` : ""}
            <h3 class="residence-card__title">${residenceTitle(r)}</h3>
            ${
              r.gross
                ? `<p class="residence-card__area">
              <strong dir="ltr" style="--len:${r.gross.length}">${r.gross}</strong>
              <span>${t("projectDetail.grossAreaLabel")}</span>
            </p>`
                : ""
            }
            ${
              r.price
                ? `<p class="residence-card__price">
              <span>${t("projectDetail.priceLabel")}</span>
              <strong>${priceHtml(r.price, r.priceFrom)}</strong>
            </p>`
                : ""
            }
            ${
              meta.length
                ? `<dl class="residence-card__meta">
              ${meta.map(([k, v]) => `<div><dt>${k}</dt><dd dir="ltr">${v}</dd></div>`).join("")}
            </dl>`
                : ""
            }
          </article>`;
          })
          .join("")}
      </div>
      ${project.residencesMoreOptions ? `<p class="residence-more">${t("projectDetail.residencesMoreOptions")}</p>` : ""}
      ${
        project.residences.some((r) => r.price)
          ? `<p class="price-note">${t(project.priceExcludesVat ? "projectDetail.residencePriceNoteExVat" : "projectDetail.residencePriceNote")}</p>`
          : ""
      }
    </section>`;
}

function renderFloorPlan(project: Project, levels: ReturnType<typeof getProjectContent>["floorPlan"]): string {
  if (!project.floorPlan?.length || !levels?.length) return "";
  return `
    <section class="detail-block">
      <h2>${t("projectDetail.floorPlanTitle")}</h2>
      <div class="floor-grid">
        ${project.floorPlan
          .map((level, i) => {
            const text = levels[i];
            if (!text) return "";
            return `
          <article class="floor-card${level.image ? " floor-card--media" : ""}" ${reveal(i, 2)}>
            ${
              level.image
                ? `<button type="button" class="floor-card__media" data-floor-index="${i}" aria-label="${text.name}">
              <img ${photoAttrs(level.image, "(max-width: 640px) calc(100vw - 32px), 400px")} alt="${level.image.alt}" width="${level.image.width}" height="${level.image.height}" loading="lazy" />
              ${level.seaView ? `<span class="floor-card__tag">${t("projectDetail.amenities.seaView")}</span>` : ""}
            </button>`
                : ""
            }
            <header class="floor-card__head">
              <span class="floor-card__index" dir="ltr">${String(i + 1).padStart(2, "0")}</span>
              <h3>${text.name}</h3>
            </header>
            ${
              level.gross && level.net
                ? `<dl class="floor-card__areas">
              <div><dt>${t("projectDetail.grossAreaLabel")}</dt><dd dir="ltr">${level.gross}</dd></div>
              <div><dt>${t("projectDetail.netAreaLabel")}</dt><dd dir="ltr">${level.net}</dd></div>
            </dl>`
                : ""
            }
            <ul class="floor-card__features">
              ${text.features.map((f) => `<li>${f}</li>`).join("")}
            </ul>
          </article>`;
          })
          .join("")}
      </div>
    </section>`;
}

const PLAY_ICON =
  '<svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg>';

const SOUND_ON_ICON =
  '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z" fill="currentColor"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>';
const MUTED_ICON =
  '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z" fill="currentColor"/><path d="m16 9 6 6M22 9l-6 6"/></svg>';
const PAUSE_ICON =
  '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>';
const EXPAND_ICON =
  '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>';
const SHRINK_ICON =
  '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg>';
const SMALL_PLAY_ICON =
  '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg>';

/**
 * Video tour, served from the site itself (no YouTube branding, suggestions or cookies).
 * Nothing but the poster loads with the page: the file is fetched once the section comes
 * near the screen, then plays muted and looped while visible. Phones get the lighter file.
 */
function renderVideo(project: Project, content: ReturnType<typeof getProjectContent>, actions: string): string {
  const video = project.video;
  if (!video) return "";
  return `
    <section class="section project-video" aria-labelledby="project-video-title">
      <div class="container project-video__grid${video.vertical ? " project-video__grid--vertical" : ""}">
        <div class="project-video__head">
          <p class="eyebrow">${t("projectDetail.videoEyebrow")}</p>
          <h2 id="project-video-title">${content.videoTitle ?? content.name}</h2>
          ${content.videoText ? `<p class="project-video__text">${content.videoText}</p>` : ""}
        </div>
        <div class="project-video__frame video-player${video.silent ? " video-player--silent" : ""}" data-video-small="${video.sources.small}" data-video-large="${video.sources.large}">
          <img class="video-player__poster" ${photoAttrs(video.poster, "(max-width: 640px) calc(100vw - 32px), 420px")} alt="${video.poster.alt}" width="${video.poster.width}" height="${video.poster.height}" loading="lazy" />
          <video class="video-player__video" muted playsinline loop preload="none" disablepictureinpicture aria-label="${content.videoTitle ?? content.name}"></video>
          <button type="button" class="video-facade video-player__start" data-video-start aria-label="${t("projectDetail.videoPlay")}">
            <span class="video-facade__play">${PLAY_ICON}</span>
            <span class="video-facade__label">${t("projectDetail.videoPlay")}</span>
          </button>
          <div class="video-player__controls">
            ${
              video.silent
                ? ""
                : `<button type="button" class="video-player__btn video-player__sound" data-video-sound aria-pressed="false">
              <span class="video-player__icon">${MUTED_ICON}</span><span class="video-player__sound-text">${t("projectDetail.videoSoundOn")}</span>
            </button>`
            }
            <div class="video-player__group">
              <button type="button" class="video-player__btn video-player__round" data-video-toggle aria-label="${t("projectDetail.videoPause")}">${PAUSE_ICON}</button>
              <button type="button" class="video-player__btn video-player__round" data-video-fullscreen aria-label="${t("projectDetail.videoFullscreen")}">${EXPAND_ICON}</button>
            </div>
          </div>
        </div>
        <div class="project-video__actions">${actions}</div>
      </div>
    </section>`;
}

const SMALL_VIDEO_QUERY = "(max-width: 640px)";

function initVideo(el: HTMLElement): void {
  el.querySelectorAll<HTMLElement>(".video-player").forEach((player) => {
    const video = player.querySelector<HTMLVideoElement>("video");
    const start = player.querySelector<HTMLButtonElement>("[data-video-start]");
    const sound = player.querySelector<HTMLButtonElement>("[data-video-sound]");
    const toggle = player.querySelector<HTMLButtonElement>("[data-video-toggle]");
    const full = player.querySelector<HTMLButtonElement>("[data-video-fullscreen]");
    // A film with no soundtrack has no sound button.
    const silent = player.classList.contains("video-player--silent");
    if (!video || !start || !toggle || !full || (!sound && !silent)) return;

    // Data saver and reduced motion: nothing loads or moves until the visitor asks.
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    const autoplay = !connection?.saveData && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let visible = false;
    let pausedByVisitor = false;

    const load = (): void => {
      if (video.getAttribute("src")) return;
      const small = window.matchMedia(SMALL_VIDEO_QUERY).matches;
      video.src = (small ? player.dataset.videoSmall : player.dataset.videoLarge) ?? "";
      video.preload = "auto";
    };
    const showStart = (on: boolean): void => {
      player.classList.toggle("is-waiting", on);
      start.hidden = !on;
    };
    const play = (): void => {
      load();
      video.play().then(() => showStart(false)).catch(() => showStart(true));
    };
    const syncSound = (): void => {
      if (!sound) return;
      sound.setAttribute("aria-pressed", String(!video.muted));
      sound.querySelector(".video-player__icon")!.innerHTML = video.muted ? MUTED_ICON : SOUND_ON_ICON;
      sound.querySelector(".video-player__sound-text")!.textContent = t(video.muted ? "projectDetail.videoSoundOn" : "projectDetail.videoSoundOff");
    };
    const syncToggle = (): void => {
      const paused = video.paused;
      toggle.innerHTML = paused ? SMALL_PLAY_ICON : PAUSE_ICON;
      toggle.setAttribute("aria-label", t(paused ? "projectDetail.videoResume" : "projectDetail.videoPause"));
    };

    video.addEventListener("playing", () => player.classList.add("is-playing"));
    // A file that can't play: keep the poster, without buttons that would do nothing.
    video.addEventListener("error", () => {
      player.classList.remove("is-playing", "is-waiting");
      start.hidden = true;
    });
    video.addEventListener("play", syncToggle);
    video.addEventListener("pause", syncToggle);
    video.addEventListener("volumechange", syncSound);

    // The big button: the visitor chose to watch, so play from the start with sound.
    start.addEventListener("click", () => {
      pausedByVisitor = false;
      load();
      video.muted = silent;
      video.currentTime = 0;
      play();
    });
    sound?.addEventListener("click", () => {
      const turningOn = video.muted;
      video.muted = !turningOn;
      // First time the sound comes on: start over so the visitor hears it from the beginning.
      if (turningOn && !player.dataset.heard) {
        player.dataset.heard = "1";
        video.currentTime = 0;
      }
      if (video.paused) {
        pausedByVisitor = false;
        play();
      }
    });
    toggle.addEventListener("click", () => {
      if (video.paused) {
        pausedByVisitor = false;
        play();
      } else {
        pausedByVisitor = true;
        video.pause();
      }
    });
    // Full screen: the whole player (so our buttons stay), or the iPhone's own video viewer,
    // which is the only full-screen mode iPhones allow.
    const appleVideo = video as HTMLVideoElement & { webkitEnterFullscreen?: () => void; webkitDisplayingFullscreen?: boolean };
    const applePlayer = player as HTMLElement & { webkitRequestFullscreen?: () => void };
    const fullscreenDoc = document as Document & { webkitFullscreenElement?: Element | null; webkitExitFullscreen?: () => void };
    const isFull = (): boolean =>
      (document.fullscreenElement ?? fullscreenDoc.webkitFullscreenElement) === player || Boolean(appleVideo.webkitDisplayingFullscreen);
    const canFull = Boolean(player.requestFullscreen || applePlayer.webkitRequestFullscreen || appleVideo.webkitEnterFullscreen);
    full.hidden = !canFull;
    const syncFull = (): void => {
      const on = isFull();
      player.classList.toggle("is-fullscreen", on);
      full.innerHTML = on ? SHRINK_ICON : EXPAND_ICON;
      full.setAttribute("aria-label", t(on ? "projectDetail.videoExitFullscreen" : "projectDetail.videoFullscreen"));
    };
    full.addEventListener("click", () => {
      if (isFull()) {
        if (document.exitFullscreen) void document.exitFullscreen().catch(() => undefined);
        else fullscreenDoc.webkitExitFullscreen?.();
        return;
      }
      if (video.paused) {
        pausedByVisitor = false;
        play();
      }
      if (player.requestFullscreen) void player.requestFullscreen().catch(() => appleVideo.webkitEnterFullscreen?.());
      else if (applePlayer.webkitRequestFullscreen) applePlayer.webkitRequestFullscreen();
      else appleVideo.webkitEnterFullscreen?.();
    });
    const onFullChange = (): void => {
      if (!player.isConnected) {
        document.removeEventListener("fullscreenchange", onFullChange);
        document.removeEventListener("webkitfullscreenchange", onFullChange);
        return;
      }
      syncFull();
    };
    document.addEventListener("fullscreenchange", onFullChange);
    document.addEventListener("webkitfullscreenchange", onFullChange);
    video.addEventListener("webkitbeginfullscreen", syncFull);
    video.addEventListener("webkitendfullscreen", syncFull);

    // Tapping the picture itself turns the sound on (what most people expect), then pauses/resumes.
    video.addEventListener("click", () => (video.muted && sound ? sound : toggle).click());

    showStart(!autoplay);
    if (!("IntersectionObserver" in window)) {
      if (autoplay) play();
      return;
    }
    // Fetch the file a little before the section arrives; play only while half of it is on screen.
    new IntersectionObserver(
      (entries, observer) => {
        if (!entries.some((e) => e.isIntersecting) || !autoplay) return;
        load();
        observer.disconnect();
      },
      { rootMargin: "400px 0px" }
    ).observe(player);
    new IntersectionObserver(
      (entries, observer) => {
        if (!player.isConnected) return observer.disconnect();
        visible = entries.some((e) => e.isIntersecting);
        if (visible && autoplay && !pausedByVisitor && video.paused) play();
        else if (!visible && !video.paused && !isFull()) video.pause();
      },
      { threshold: 0.5 }
    ).observe(player);
    const onVisibility = (): void => {
      if (!player.isConnected) return document.removeEventListener("visibilitychange", onVisibility);
      if (document.hidden && !video.paused) video.pause();
      else if (!document.hidden && visible && autoplay && !pausedByVisitor && video.paused && player.classList.contains("is-playing")) play();
    };
    document.addEventListener("visibilitychange", onVisibility);
  });
}

/** Phones: the long description opens collapsed to a few lines, with a "Read more" toggle. */
const COLLAPSE_QUERY = window.matchMedia("(max-width: 640px)");

function initReadMore(el: HTMLElement): void {
  const text = el.querySelector<HTMLElement>(".project-detail__description");
  const button = el.querySelector<HTMLButtonElement>(".read-more");
  if (!text || !button) return;
  let expanded = false;

  const update = () => {
    text.classList.toggle("is-collapsed", !expanded);
    // Only offer the toggle when the collapsed text actually hides something.
    const clipped = text.scrollHeight > text.clientHeight + 2;
    button.hidden = !expanded && !clipped;
    if (button.hidden) text.classList.remove("is-collapsed");
    button.textContent = t(expanded ? "common.readLess" : "common.readMore");
    button.setAttribute("aria-expanded", String(expanded));
  };

  button.addEventListener("click", () => {
    expanded = !expanded;
    update();
    if (!expanded) text.scrollIntoView({ block: "nearest" });
  });
  COLLAPSE_QUERY.addEventListener("change", () => {
    if (text.isConnected) update();
  });
  update();
}

const SEAL_ICON =
  '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.8 4.5 5.6v5.6c0 4.6 3.1 8.6 7.5 10 4.4-1.4 7.5-5.4 7.5-10V5.6z"/><path d="m8.6 12 2.4 2.4 4.6-4.8"/></svg>';
const TICK_ICON =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 5 5 9-10"/></svg>';
const DOC_ICON =
  '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/></svg>';

/** Keeps a Latin term in brackets, e.g. "(Müstakil Tapu)", in one piece and in reading order inside Arabic text. */
const isolateTerms = (text: string) => text.replace(/\(([^()]*[A-Za-z][^()]*)\)/g, '(<bdi dir="ltr" class="nowrap">$1</bdi>)');

/** "Verified Project Card": legal and technical facts the team confirmed, with the date they were last checked. */
function renderVerified(project: Project, name: string, values?: Record<string, string>): string {
  const verified = project.verified;
  if (!verified || !values) return "";
  const items = verified.items.filter((key) => values[key]);
  if (!items.length) return "";
  const [y, m, d] = verified.updated.split("-").map(Number);
  const date = new Intl.DateTimeFormat(intlTag(), { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(
    Date.UTC(y, m - 1, d)
  );
  const documentsHref = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
    `${t("projectDetail.verified.documentsMessage", { name })}\n${window.location.origin}${link(`/projects/${project.slug}`)}`
  )}`;
  return `
          <section class="detail-block verified-card" aria-labelledby="verified-title">
            <header class="verified-card__head">
              <span class="verified-card__seal">${SEAL_ICON}</span>
              <div class="verified-card__heading">
                <h2 id="verified-title">${t("projectDetail.verified.title")}</h2>
                <p>${t("projectDetail.verified.subtitle")}</p>
              </div>
              <span class="verified-card__date">${t("projectDetail.verified.updated", { date })}</span>
            </header>
            <dl class="verified-card__list">
              ${items
                .map(
                  (key, i) => `
              <div class="verified-card__item" ${reveal(i, 2)}>
                <span class="verified-card__tick">${TICK_ICON}</span>
                <dt>${isolateTerms(t(`projectDetail.verified.labels.${key}`))}</dt>
                <dd>${isolateTerms(values[key])}</dd>
              </div>`
                )
                .join("")}
            </dl>
            ${
              verified.documents
                ? `<footer class="verified-card__foot">
              <p>${t("projectDetail.verified.note")}</p>
              <a class="btn btn--outline" href="${documentsHref}" target="_blank" rel="noopener">${DOC_ICON}${t("projectDetail.verified.documentsButton")}</a>
            </footer>`
                : ""
            }
          </section>`;
}

function renderAmenities(project: Project): string {
  if (!project.amenities?.length) return "";
  // Three columns when that fills every row (6, 9…) and four doesn't.
  const n = project.amenities.length;
  const cols = n % 3 === 0 && n % 4 !== 0 ? 3 : 4;
  return `
    <section class="detail-block">
      <h2>${t("projectDetail.amenitiesTitle")}</h2>
      <ul class="amenity-grid${cols === 3 ? " amenity-grid--3" : ""}">
        ${project.amenities
          .map(
            (a, i) => `
          <li class="amenity-grid__item" ${reveal(i, cols)}>
            <span class="amenity-grid__icon">${amenityIcon(a)}</span>
            <span>${t(`projectDetail.amenities.${a}`)}</span>
          </li>`
          )
          .join("")}
      </ul>
    </section>`;
}

/** How many photos the strip under the key facts shows before its "All photos" tile. */
const STRIP_PHOTOS = 8;

/**
 * A swipeable row of photos right under the key facts, so a visitor sees the project before reading
 * about it (the full gallery stays further down). The cover is already the hero, so the row starts
 * with the second photo; the last tile opens the whole set.
 */
function renderPhotoStrip(gallery: Project["gallery"]): string {
  if (gallery.length < 4) return "";
  const shown = gallery.slice(1, 1 + STRIP_PHOTOS);
  // Wide screens show four tiles, so the fourth carries the label there; phones swipe to the last one.
  const labelled = (i: number) => shown.length >= 4 && (i === 3 || i === shown.length - 1);
  return `
    <section class="photo-strip" aria-label="${t("projectDetail.photosTitle")}">
      <div class="container">
        <div class="photo-strip__track" id="project-photo-strip" style="--strip-columns: ${Math.min(4, shown.length)}">
          ${shown
            .map(
              (img, i) => `
          <button type="button" class="photo-strip__item" data-index="${i + 1}">
            <img ${photoAttrs(img, "(max-width: 720px) 76vw, 300px")} alt="${img.alt}" width="${img.width}" height="${img.height}" ${i < 2 ? "" : 'loading="lazy" '}decoding="async" />
            ${labelled(i) ? `<span class="photo-strip__more"><span>${t("projectDetail.photosAll", { count: `<bdi dir="ltr">${gallery.length}</bdi>` })}</span></span>` : ""}
          </button>`
            )
            .join("")}
        </div>
      </div>
    </section>`;
}

let stopProjectBar: () => void = () => {};

/**
 * Phones only (CSS): once the hero has scrolled away, a bar with WhatsApp and "Request the price" stays
 * at the bottom, and steps aside wherever the page offers the same thing itself (the contact card,
 * the short form) and over the footer.
 */
function initProjectBar(el: HTMLElement, slug: string): void {
  stopProjectBar();
  const bar = el.querySelector<HTMLElement>("#project-bar");
  const hero = el.querySelector<HTMLElement>(".project-hero");
  if (!bar || !hero || !("IntersectionObserver" in window)) return;

  const inView = new Set<Element>();
  let pastHero = false;
  const update = () => bar.classList.toggle("is-visible", pastHero && inView.size === 0);

  const heroWatch = new IntersectionObserver(([entry]) => {
    pastHero = !entry.isIntersecting && entry.boundingClientRect.top < 0;
    update();
  });
  heroWatch.observe(hero);

  const ownOffers = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) inView.add(entry.target);
      else inView.delete(entry.target);
    }
    update();
  });
  el.querySelectorAll(".cta-card, #project-quick-form, #catalog-form").forEach((node) => ownOffers.observe(node));
  const footer = document.querySelector("#site-footer");
  if (footer) ownOffers.observe(footer);

  bar.querySelector<HTMLButtonElement>("[data-project-bar-request]")?.addEventListener("click", () => {
    reportAction("interested", slug);
    const form = el.querySelector<HTMLElement>("#project-inquiry");
    form?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  });

  stopProjectBar = () => {
    heroWatch.disconnect();
    ownOffers.disconnect();
    stopProjectBar = () => {};
  };
}

function renderLocation(project: Project, name: string, nearby: ReturnType<typeof getProjectContent>["nearby"]): string {
  return `
    <section class="detail-block" id="project-location">
      <h2>${t("projectDetail.locationTitle")}</h2>
      ${renderProjectMap(project, name)}
      ${
        nearby?.length
          ? `<ul class="nearby-list">
        ${nearby
          .map(
            (n, i) => `
          <li ${reveal(i, 2)}>
            <span class="nearby-list__place">${n.place}</span>
            ${n.time ? `<span class="nearby-list__time">${n.time}</span>` : ""}
          </li>`
          )
          .join("")}
      </ul>`
          : ""
      }
      ${renderDistrictGuide(project)}
    </section>`;
}

/** Link to our blog guide for the project's district, so readers and search engines move between the two. */
function renderDistrictGuide(project: Project): string {
  const post = blogPosts.find((p) => p.district === project.district);
  if (!post) return "";
  const { title, excerpt } = tRaw<{ title: string; excerpt: string }>(`blogData.${post.slug}`);
  const href = link(`/blog/${post.slug}`);
  return `
      <a class="district-guide" href="${href}" data-reveal>
        <img ${photoAttrs(post.coverImage, "(max-width: 640px) 112px, 160px")} alt="" width="${post.coverImage.width}" height="${post.coverImage.height}" loading="lazy" />
        <span class="district-guide__body">
          <span class="district-guide__label">${t("projectDetail.districtGuideLabel")}</span>
          <span class="district-guide__title">${title}</span>
          <span class="district-guide__excerpt">${excerpt}</span>
          <span class="district-guide__cta">${t("projectDetail.districtGuideCta")}
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg>
          </span>
        </span>
      </a>`;
}

export function renderProjectDetail(el: HTMLElement, slug: string): void {
  const project = getProjectBySlug(slug);
  if (!project) {
    renderNotFound(el);
    return;
  }

  const content = getProjectContent(project.slug);
  const gallery = [project.coverImage, ...project.gallery];
  const others = getSortedProjects().filter((p) => p.slug !== project.slug).slice(0, 3);
  const place = placeLine(project.district, project.city);
  const price =
    project.price === "on-request"
      ? t("projectDetail.priceOnRequest")
      : project.price
        ? priceHtml(project.price, project.priceFrom)
        : "";
  const plan = project.paymentPlan
    ? t("projectDetail.paymentPlanValue", {
        down: `<bdi dir="ltr">${project.paymentPlan.downPercent}%</bdi>`,
        months: `<bdi dir="ltr">${planMonths(project.paymentPlan)}</bdi>`
      })
    : "";
  const inquiryHref = `${link("/contact")}?project=${project.slug}`;
  const whatsappHref = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(t("projectDetail.whatsappMessage", { name: content.name }))}`;
  const contactActions = `
          <a class="btn btn--primary" href="${inquiryHref}">${t("projectDetail.ctaButton")}</a>
          <a class="btn btn--whatsapp" href="${whatsappHref}" target="_blank" rel="noopener">${WHATSAPP_ICON}${t("projectDetail.whatsappButton")}</a>`;

  // Ad landing pages repeat this card after the highlights; on phones the sidebar
  // falls to the very end of the page, so CSS shows that copy there instead.
  const ctaCard = (modifier: string) => `
          <div class="cta-card${modifier}">
            <h3>${t("projectDetail.ctaTitle")}</h3>
            <p>${t("projectDetail.ctaText")}</p>
            <div class="cta-card__actions">
              <a class="btn btn--primary btn--block" href="${inquiryHref}">${t("projectDetail.ctaButton")}</a>
              <a class="btn btn--whatsapp btn--block" href="${whatsappHref}" target="_blank" rel="noopener">
                ${WHATSAPP_ICON}
                ${t("projectDetail.whatsappButton")}
              </a>
              ${project.soldOut ? "" : `<a class="btn btn--tour btn--block" href="${videoTourHref([project.slug])}">${VIDEO_TOUR_ICON}${t("videoTour.cardButton")}</a>`}
            </div>
          </div>`;

  el.innerHTML = `
    <section class="project-hero${project.landing ? " project-hero--landing" : ""}" style="${heroBackground(project.coverImage, project.landing ? LANDING_SHADE : "linear-gradient(180deg, rgba(15,20,18,.35), rgba(15,20,18,.88))")}">
      <div class="container project-hero__inner">
        <a class="back-link" href="${link("/projects")}">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>
          ${t("projectDetail.backLabel")}
        </a>
        <div class="project-hero__badges">
          <span class="badge badge--${project.status}">${projectStatusLabel(project.status)}</span>
          ${project.unitsAvailable ? `<span class="badge badge--available">${t("common.unitsAvailable")}</span>` : ""}
          ${project.soldOut ? `<span class="badge badge--sold-out">${t("common.soldOut")}</span>` : ""}
          ${project.soldOut ? "" : favoriteButton(project.slug, "hero")}
        </div>
        <h1>${content.name}</h1>
        <p class="project-hero__tagline">${content.tagline}</p>
        <p class="project-hero__location">${place}${project.timeline ? ` · <span dir="ltr">${project.timeline}</span>` : ""}</p>
        ${price ? `<p class="project-hero__price">${t("projectDetail.priceLabel")}: ${price}</p>` : ""}
        ${plan ? `<p class="project-hero__price project-hero__plan">${t("projectDetail.paymentPlanLabel")}: ${plan}</p>` : ""}
        ${
          project.landing
            ? `<div class="project-hero__actions"><a class="btn btn--primary" href="${inquiryHref}">${t("projectDetail.ctaButton")}</a></div>`
            : ""
        }
      </div>
    </section>

    <section class="project-stats" aria-label="${t("projectDetail.keyFactsTitle")}">
      <div class="container">
        <dl class="project-stats__grid">
          ${project.stats
            .map(
              (s) => `
            <div class="project-stats__item${isLongStat(s.value) ? " project-stats__item--long" : ""}">
              <dt><span class="project-stats__icon">${statIcon(s.labelKey)}</span>${t(`common.statLabels.${s.labelKey}`)}</dt>
              <dd dir="ltr"${countsUp(s.value, s.labelKey) ? ` data-stat-value="${s.value}"` : ""}>${s.value}</dd>
            </div>`
            )
            .join("")}
        </dl>
      </div>
    </section>

    ${renderPhotoStrip(gallery)}

    ${renderVideo(project, content, contactActions)}

    <section class="section project-detail">
      <div class="container project-detail__grid">
        <div class="project-detail__main">
          <section class="detail-block">
            <h2>${t("projectDetail.overviewTitle")}</h2>
            <p class="project-detail__description" id="project-description">${content.longDescription}</p>
            <button type="button" class="read-more" aria-controls="project-description" aria-expanded="false" hidden>${t("common.readMore")}</button>
          </section>

          <section class="detail-block">
            <h2>${t("projectDetail.highlightsTitle")}</h2>
            <ul class="highlight-list">
              ${content.highlights.map((h, i) => `<li ${reveal(i, 8)}>${h}</li>`).join("")}
            </ul>
          </section>

          ${project.landing ? ctaCard(" cta-card--inline") : ""}

          ${renderCatalogOffer(project, content.name)}

          ${renderVerified(project, content.name, content.verified)}

          ${renderResidences(project)}
          ${renderPlanCalculator(project, residenceTitle)}
          ${renderFloorPlan(project, content.floorPlan)}
          ${renderAmenities(project)}
          ${renderLocation(project, content.name, content.nearby)}

          <section class="detail-block">
            <h2>${t("projectDetail.galleryTitle")}</h2>
            <div class="gallery-grid" id="project-gallery">
              ${gallery
                .map(
                  (img, i) => `
                <button type="button" class="gallery-grid__item${i === 0 ? " gallery-grid__item--wide" : ""}${i === gallery.length - 1 ? galleryTail(gallery.length) : ""}" data-index="${i}">
                  <img ${photoAttrs(img, i === 0 || (i === gallery.length - 1 && galleryTail(gallery.length)) ? "(max-width: 720px) 100vw, 800px" : "(max-width: 720px) 50vw, 280px")} alt="${img.alt}" width="${img.width}" height="${img.height}" loading="lazy" />
                </button>`
                )
                .join("")}
            </div>
          </section>

          ${renderSiteProgress(project)}

          ${project.soldOut ? "" : `<section class="detail-block">${renderVideoTourInvite({ slugs: [project.slug], name: content.name })}</section>`}
        </div>

        <aside class="project-detail__sidebar">
          <div class="fact-card">
            <h3>${t("projectDetail.keyFactsTitle")}</h3>
            <dl class="fact-list">
              <div>
                <dt>${t("projectDetail.locationLabel")}</dt>
                <dd>${place}</dd>
              </div>
              ${
                project.timeline
                  ? `<div>
                <dt>${t("projectDetail.timelineLabel")}</dt>
                <dd dir="ltr">${project.timeline}</dd>
              </div>`
                  : ""
              }
              <div>
                <dt>${t("projectDetail.statusLabel")}</dt>
                <dd>${projectStatusLabel(project.status)}</dd>
              </div>
              ${
                project.unitsAvailable || project.soldOut
                  ? `<div>
                <dt>${t("projectDetail.availabilityLabel")}</dt>
                <dd>${t(project.soldOut ? "projectDetail.soldOutLong" : "projectDetail.unitsAvailableLong")}</dd>
              </div>`
                  : ""
              }
              ${
                price
                  ? `<div>
                <dt>${t("projectDetail.priceLabel")}</dt>
                <dd>${price}${project.price === "on-request" ? "" : `<small class="price-note">${t(project.priceExcludesVat ? "projectDetail.priceNoteExVat" : "projectDetail.priceNote")}</small>`}</dd>
              </div>`
                  : ""
              }
              ${
                plan
                  ? `<div>
                <dt>${t("projectDetail.paymentPlanLabel")}</dt>
                <dd>${plan}</dd>
              </div>`
                  : ""
              }
              ${
                project.developer
                  ? `<div>
                <dt>${t("projectDetail.developerLabel")}</dt>
                <dd dir="ltr">${project.developer}</dd>
              </div>`
                  : ""
              }
              <div>
                <dt>${t("projectDetail.updatedLabel")}</dt>
                <dd><time datetime="${project.updated}">${formatDate(project.updated)}</time></dd>
              </div>
            </dl>
          </div>

          ${ctaCard(project.landing ? " cta-card--aside" : "")}
          ${project.soldOut ? "" : `<a class="compare-link" href="${link("/compare")}?projects=${project.slug}">${t("projectDetail.compareLink")}</a>`}
        </aside>
      </div>
    </section>

    ${renderProjectQuickForm(content.name)}

    ${
      project.soldOut
        ? ""
        : `
    <div class="project-bar" id="project-bar">
      <a class="btn btn--whatsapp project-bar__btn" href="${whatsappHref}" target="_blank" rel="noopener">${WHATSAPP_ICON}${t("projectDetail.bar.whatsapp")}</a>
      <button type="button" class="btn btn--primary project-bar__btn" data-project-bar-request>${t(project.price === "on-request" || !project.price ? "projectDetail.bar.requestPrice" : "projectDetail.bar.requestDetails")}</button>
    </div>`
    }

    ${
      others.length
        ? `
    <section class="section other-projects">
      <div class="container">
        <h2 class="section-title">${t("projectDetail.otherProjectsTitle")}</h2>
        <div class="project-grid">
          ${others.map((p) => renderProjectCard(p)).join("")}
        </div>
      </div>
    </section>`
        : ""
    }
  `;

  initStatCounters(el);
  initScrollReveal(el);
  initProjectMap(el);
  initVideo(el);
  initReadMore(el);
  initProjectQuickForm(el, project, content.name);
  initCatalogOffer(el, project, content.name);
  initPlanCalculator(el, project, content.name);
  initProjectBar(el, project.slug);

  el.querySelectorAll<HTMLButtonElement>("#project-photo-strip .photo-strip__item").forEach((btn) => {
    btn.addEventListener("click", () => {
      openLightbox(gallery.map((g) => ({ src: g.src, alt: g.alt, srcset: photoSrcset(g) })), Number(btn.dataset.index));
    });
  });

  const floorImages = (project.floorPlan ?? []).flatMap((f) => (f.image ? [f.image] : []));
  el.querySelectorAll<HTMLButtonElement>(".floor-card__media").forEach((btn) => {
    btn.addEventListener("click", () => {
      const image = project.floorPlan![Number(btn.dataset.floorIndex)].image!;
      openLightbox(floorImages.map((g) => ({ src: g.src, alt: g.alt, srcset: photoSrcset(g) })), floorImages.indexOf(image));
    });
  });

  const plans = (project.residences ?? []).flatMap((r) => (r.plan ? [r.plan] : []));
  el.querySelectorAll<HTMLButtonElement>(".residence-card__plan").forEach((btn) => {
    btn.addEventListener("click", () => {
      const plan = project.residences![Number(btn.dataset.planIndex)].plan!;
      openLightbox(plans.map((g) => ({ src: g.src, alt: g.alt, srcset: photoSrcset(g) })), plans.indexOf(plan));
    });
  });

  const progress = project.siteProgress?.photos ?? [];
  el.querySelectorAll<HTMLButtonElement>("#project-site-progress .gallery-grid__item").forEach((btn) => {
    btn.addEventListener("click", () => {
      openLightbox(progress.map((g) => ({ src: g.src, alt: g.alt, srcset: photoSrcset(g) })), Number(btn.dataset.index));
    });
  });

  const galleryEl = el.querySelector<HTMLElement>("#project-gallery")!;
  galleryEl.querySelectorAll<HTMLButtonElement>(".gallery-grid__item").forEach((btn) => {
    btn.addEventListener("click", () => {
      const index = Number(btn.dataset.index);
      openLightbox(gallery.map((g) => ({ src: g.src, alt: g.alt, srcset: photoSrcset(g) })), index);
    });
  });
}
