/**
 * Puts each indexable page's real content into its HTML file (dist/ar/projects/index.html ...),
 * so search engines read the text without running JavaScript.
 *
 * Runs after `vite build` (which already wrote one file per page and locale with the <head> tags):
 * the app's own router renders every page inside happy-dom, and the markup goes into <div id="app">.
 * It is hidden ([data-prerendered] { visibility: hidden }) until the app starts and renders the page
 * again, so visitors see exactly what they saw before; crawlers that skip JavaScript get the text.
 */
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "vite";
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { i18nSplit } from "../i18n-split-plugin.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "../..");
const dist = resolve(root, "dist");
const tmp = resolve(root, ".prerender");
const HIDE = "<style>[data-prerendered]{visibility:hidden}</style>";
/** Runs as the page is parsed, before the app: folds the header on the same widths as header.ts (COMPACT_QUERY). */
const FOLD_HEADER =
  '<script>(function(h){if(h&&matchMedia("(max-width: 1179px)").matches)h.classList.add("site-header--compact")})(document.getElementById("site-header"))</script>';

/** The page's hero photo (heroBackground in utils/responsiveImage) is a CSS background the browser only
 *  finds after the stylesheet: preload it, the phone copy and the full photo on the same 900px split as layout.css. */
function heroPreload(markup) {
  const m = markup.match(/--hero-photo: url\('([^']+)'\); --hero-photo-sm: url\('([^']+)'\)/);
  if (!m) return "";
  const link = (href, media) => `<link rel="preload" as="image" href="${href}" media="${media}" fetchpriority="high">`;
  return `  ${link(m[2], "(max-width: 900px)")}\n    ${link(m[1], "(min-width: 901px)")}\n  `;
}

await build({
  root,
  configFile: false,
  logLevel: "warn",
  // Never reach the real database while building; pages that load data render their empty state.
  define: {
    "import.meta.env.VITE_SUPABASE_URL": JSON.stringify("http://127.0.0.1:9"),
    "import.meta.env.VITE_SUPABASE_ANON_KEY": JSON.stringify("prerender")
  },
  // The app imports its dictionary parts from this plugin; here they are never fetched (entry.ts registers whole dictionaries).
  plugins: [i18nSplit(root)],
  build: { ssr: resolve(here, "entry.ts"), outDir: tmp, emptyOutDir: true, minify: false }
});

// The real address, so links that carry the page URL (e.g. WhatsApp messages) are right.
// No network at all: no iframes (the contact map), scripts, styles or navigation are fetched,
// and fetch/sendBeacon are switched off below (visitor tracker, data requests).
const siteUrl = (process.env.VITE_SITE_URL || "https://www.hadararealestate.com").replace(/\/$/, "");
GlobalRegistrator.register({
  url: `${siteUrl}/`,
  width: 1280,
  height: 800,
  settings: {
    disableJavaScriptFileLoading: true,
    disableCSSFileLoading: true,
    disableIframePageLoading: true,
    handleDisabledFileLoadingAsSuccess: true,
    navigation: { disableChildFrameNavigation: true, disableChildPageNavigation: true, disableMainFrameNavigation: true }
  }
});
window.fetch = globalThis.fetch = () => Promise.reject(new Error("offline at build time"));
navigator.sendBeacon = () => false;
process.on("unhandledRejection", () => {}); // data requests that fail offline
const quiet = console.error;
console.error = () => {}; // e.g. "Supabase env vars missing" when built without them
const app = await import(pathToFileURL(resolve(tmp, "entry.js")).href);

const container = document.createElement("div");
container.id = "app";
document.body.appendChild(container);

let started = false;
let count = 0;
const empty = [];
for (const route of app.indexableRoutes()) {
  for (const locale of app.locales) {
    const path = app.localizePath(app.routePath(route), locale);
    history.replaceState(null, "", path);
    if (!started) {
      app.startRouter(container);
      started = true;
    } else {
      window.dispatchEvent(new PopStateEvent("popstate"));
    }
    const shell = container.querySelector(".site-shell");
    const main = container.querySelector("#main-content");
    if (!shell || !main || main.textContent.trim().length < 200) empty.push(path);
    shell.setAttribute("data-prerendered", "");
    // Project pages (the ad landing pages) show this copy at once instead of waiting for the app:
    // their text and hero paint seconds earlier on a slow phone. The app then draws the same page
    // over it. Only the header needs a nudge first: on narrow screens the app folds it into the menu.
    const visible = route.name === "project";
    let markup = container.innerHTML.trim();
    if (visible) {
      shell.removeAttribute("data-prerendered");
      markup = container.innerHTML.trim().replace(/(<header id="site-header"[^>]*>[\s\S]*?<\/header>)/, `$1${FOLD_HEADER}`);
    }

    const file = resolve(dist, path === "/" ? "index.html" : `${path.slice(1)}/index.html`);
    if (!existsSync(file)) throw new Error(`prerender: missing ${file}`);
    const html = readFileSync(file, "utf8");
    if (!html.includes('<div id="app"></div>')) throw new Error(`prerender: no empty #app in ${file}`);
    writeFileSync(
      file,
      html.replace("</head>", `${heroPreload(markup)}  ${visible ? "" : HIDE}\n  </head>`).replace('<div id="app"></div>', () => `<div id="app">${markup}</div>`)
    );
    count++;
  }
}

console.error = quiet;
rmSync(tmp, { recursive: true, force: true });
if (empty.length) {
  console.error(`prerender: pages with almost no text: ${empty.join(", ")}`);
  process.exit(1);
}
console.log(`prerender: ${count} pages`);
process.exit(0);
