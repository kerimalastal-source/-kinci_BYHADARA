// GEO audit phase 1 (2026-12-09): the page data carries the project's facts (offer, sizes, units, amenities,
// last update), articles list their official sources, and add-article.py accepts only .gov.tr sources.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { buildSync } from "esbuild";

const dir = mkdtempSync(join(tmpdir(), "geo-"));
const entry = join(dir, "entry.ts");
writeFileSync(
  entry,
  `import "${process.cwd()}/src/i18n/all";
export { buildMeta } from "${process.cwd()}/src/seo/meta";
export { projects } from "${process.cwd()}/src/data/projects";
export { blogPosts } from "${process.cwd()}/src/data/blog";`
);
const out = join(dir, "bundle.mjs");
buildSync({ entryPoints: [entry], bundle: true, platform: "node", format: "esm", outfile: out, logLevel: "error", loader: { ".json": "json" } });
const { buildMeta, projects, blogPosts } = await import(out);

const listing = (slug, locale = "en") => buildMeta({ name: "project", slug }, locale).jsonLd.find((d) => d["@type"] === "RealEstateListing");

test("every project has a real last-update date", () => {
  for (const p of projects) assert.match(p.updated, /^2026-\d\d-\d\d$/, p.slug);
});

test("a single price becomes an Offer, a range an AggregateOffer, on-request no offer", () => {
  const villa = listing("marmara-haven-villa");
  assert.equal(villa.offers["@type"], "Offer");
  assert.equal(villa.offers.price, 1450000);
  assert.equal(villa.offers.priceCurrency, "USD");
  assert.equal(villa.dateModified, projects.find((p) => p.slug === "marmara-haven-villa").updated);
  assert.equal(villa.mainEntity["@type"], "SingleFamilyResidence");
  assert.equal(villa.mainEntity.numberOfBedrooms, 5);

  const range = listing("buyukyali");
  assert.equal(range.offers["@type"], "AggregateOffer");
  assert.equal(range.offers.lowPrice, 1079000);
  assert.equal(range.offers.highPrice, 3859000);

  const from = listing("hayat-flora");
  assert.equal(from.offers["@type"], "AggregateOffer");
  assert.equal(from.offers.lowPrice, 380000);
  assert.equal(from.offers.highPrice, undefined);

  assert.equal(listing("diamond-marin").offers, undefined);
});

test("units, unit types with sizes and amenities come from projects.ts", () => {
  const casablu = listing("casablu-vadi").mainEntity;
  assert.equal(casablu["@type"], "ApartmentComplex");
  assert.equal(casablu.numberOfAccommodationUnits, 71);
  const twoBed = casablu.containsPlace.find((r) => r.name === "2+1");
  assert.equal(twoBed.numberOfBedrooms, 2);
  assert.equal(twoBed.floorSize.unitCode, "MTK");
  assert.ok(twoBed.floorSize.minValue < twoBed.floorSize.maxValue);
  assert.ok(casablu.amenityFeature.length > 0);
  for (const a of casablu.amenityFeature) assert.ok(!a.name.startsWith("projectDetail."), a.name);
  // A neighbourhood is not a district: the address names the district on the map.
  assert.equal(listing("tual-comfort").mainEntity.address.addressLocality, "Avcılar");
});

test("an article with sources lists them as citation; one without has none", () => {
  const withSources = blogPosts.find((p) => p.sources?.length);
  assert.ok(withSources, "at least one article has sources");
  const post = buildMeta({ name: "blog-post", slug: withSources.slug }, "ar").jsonLd.find((d) => d["@type"] === "BlogPosting");
  assert.equal(post.citation.length, withSources.sources.length);
  for (const c of post.citation) assert.match(c.url, /^https:\/\/([a-z0-9-]+\.)*gov\.tr\//);
  const other = blogPosts.find((p) => !p.sources);
  const plain = buildMeta({ name: "blog-post", slug: other.slug }, "en").jsonLd.find((d) => d["@type"] === "BlogPosting");
  assert.equal(plain.citation, undefined);
});

test("add-article.py accepts only official .gov.tr sources", () => {
  const check = (sources) =>
    spawnSync("python3", ["-c", `import importlib.util,json,sys
spec=importlib.util.spec_from_file_location("a","scripts/blog/add-article.py")
m=importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
m.article_sources({"sources": json.loads(sys.argv[1])})`, JSON.stringify(sources)], { encoding: "utf8" });
  assert.equal(check([{ title: "Tapu Kanunu (2644)", url: "https://www.mevzuat.gov.tr/MevzuatMetin/1.5.2644.pdf" }]).status, 0);
  assert.notEqual(check([{ title: "Blog", url: "https://example.com/tapu" }]).status, 0);
  assert.notEqual(check([{ title: "Fake", url: "https://gov.tr.evil.com/x" }]).status, 0);
  assert.notEqual(check([{ title: "Plain http", url: "http://www.mevzuat.gov.tr/x" }]).status, 0);
  assert.notEqual(check([{ title: "<b>x</b>", url: "https://www.mevzuat.gov.tr/x" }]).status, 0);
  assert.notEqual(check([]).status, 0);
});

// Phase 2 (2026-12-09): "In brief" summaries, the editor, and the editorial policy page.
test("articles with a summary carry it as abstract, and every article names its editor", () => {
  const post = buildMeta({ name: "blog-post", slug: "monthly-fees-aidat" }, "ar").jsonLd.find((d) => d["@type"] === "BlogPosting");
  assert.ok(post.abstract && post.abstract.length > 50);
  assert.equal(post.editor["@type"], "Person");
  assert.equal(post.editor.name, "Kerim Emir");
  assert.ok(post.editor.url.endsWith("/ar/editorial-policy"));
  assert.ok(post.citation.some((c) => c.url.includes("1.5.634")));
  const law = buildMeta({ name: "law", id: "investor-residence-3-5-years" }, "en").jsonLd.find((d) => d["@type"] === "NewsArticle");
  assert.equal(law.editor.name, "Kerim Emir");
});

test("the editorial policy page is indexable with the editor as a Person", () => {
  const meta = buildMeta({ name: "editorial-policy" }, "en");
  assert.equal(meta.noindex, false);
  assert.ok(meta.canonical.endsWith("/editorial-policy"));
  const person = meta.jsonLd.find((d) => d["@type"] === "Person");
  assert.equal(person.jobTitle, "Real Estate Consultant");
  assert.ok(person.alternateName.includes("كريم الأمير"));
});
