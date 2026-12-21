// Is it a person? Device, engagement and the morning visitor report (api/_lib/visitInsights.ts,
// visitReport.ts, visitRecord.ts refreshAlert, api/track.ts { type: "engagement" },
// supabase/migrations/0018_visit_insights.sql). Run with `npm test`: the SQL runs on a real
// Postgres (PGlite); Telegram and the Supabase REST API are fakes routed to that database.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { PGlite } from "@electric-sql/pglite";
import { alertHold, classifyVisit, isOddScreen, isServerDesktop, isSilentDesktop, isTallDesktop, parseUserAgent, timeZoneMismatch, visitIntent } from "../.test-build/_lib/visitInsights.js";
import { readVisits, visitReportMessage } from "../.test-build/_lib/visitReport.js";
import { recordVisit } from "../.test-build/_lib/visitRecord.js";
import { POST } from "../.test-build/track.js";

const MIGRATIONS = new URL("../supabase/migrations/", import.meta.url);
const SECRET = "x".repeat(40);

/** Every migration from 0002 on, the way they've been run in production (0018 twice: it must be re-runnable). */
async function database() {
  const db = new PGlite();
  await db.exec(`create role anon; create role authenticated; create schema auth;
    create function auth.uid() returns uuid language sql as 'select null::uuid';
    create table public.listings (id int); create function public.is_admin() returns boolean language sql as 'select true';`);
  for (const file of readdirSync(MIGRATIONS).filter((f) => f.endsWith(".sql") && f >= "0002").sort()) {
    await db.exec(readFileSync(new URL(file, MIGRATIONS), "utf8"));
  }
  await db.exec(readFileSync(new URL("0018_visit_insights.sql", MIGRATIONS), "utf8"));
  await db.query("insert into public.internal_secrets (name, value) values ('cron', $1) on conflict (name) do update set value = excluded.value", [SECRET]);
  return db;
}

function fakeServices(db) {
  process.env.VITE_SUPABASE_URL = "https://supabase.test";
  process.env.VITE_SUPABASE_ANON_KEY = "anon";
  process.env.TELEGRAM_BOT_TOKEN = "test-token";
  process.env.TELEGRAM_CHAT_ID = "1";
  const telegram = [];
  let nextId = 100;
  globalThis.fetch = async (url, init) => {
    url = String(url);
    const body = init?.body ? JSON.parse(init.body) : {};
    if (url.startsWith("https://supabase.test/rest/v1/rpc/")) {
      const fn = url.split("/").pop();
      const found = (await db.query("select count(*)::int as n from pg_proc where proname = $1", [fn])).rows[0].n;
      if (!found) return new Response(JSON.stringify({ code: "PGRST202" }), { status: 404 });
      const keys = Object.keys(body);
      const sql = `select public.${fn}(${keys.map((k, i) => `${k} => $${i + 1}`).join(", ")}) as r`;
      const result = await db.query(sql, keys.map((k) => body[k]));
      return new Response(JSON.stringify(result.rows[0].r ?? null), { status: 200 });
    }
    if (url.startsWith("https://api.telegram.org/")) {
      const method = url.split("/").pop();
      telegram.push({ method, ...body });
      return new Response(JSON.stringify({ ok: true, result: method === "sendMessage" ? { message_id: nextId++ } : true }), { status: 200 });
    }
    throw new Error(`unexpected fetch ${url}`);
  };
  return telegram;
}

const view = (over = {}) => ({
  sessionId: randomUUID(),
  path: "/ar/projects/marmara-haven-villa",
  locale: "ar",
  referrer: "google.com",
  title: "",
  landingPath: "",
  landingTitle: "",
  trail: [],
  trailSkipped: 0,
  campaign: "",
  device: "mobile",
  viewId: "view-0001",
  tz: "Asia/Riyadh",
  screen: "390x844",
  webdriver: false,
  os: "iOS",
  browser: "Safari",
  ...over
});
const RIYADH = { country: "SA", city: "Riyadh" };
const ORIGIN = "https://www.hadararealestate.com";
const quiet = { settleMs: 0 };
const q = async (db, sql, params = []) => (await db.query(sql, params)).rows;
const until = async (check, ms = 2000) => {
  const end = Date.now() + ms;
  while (!check()) {
    if (Date.now() > end) throw new Error("timed out");
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
};

test("parseUserAgent, time zones", () => {
  assert.deepEqual(parseUserAgent("Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1"), { os: "iOS", browser: "Safari" });
  assert.equal(parseUserAgent("Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 340.0").browser, "Instagram");
  assert.equal(parseUserAgent("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0 Safari/537.36").os, "Windows");
  assert.equal(timeZoneMismatch("Asia/Riyadh", "SA"), false);
  assert.equal(timeZoneMismatch("America/New_York", "SA"), true);
});

test("classifyVisit: contact real unless from a data-center town or a driven browser, automation bot, one silent page pending", () => {
  const base = { pages: [{ path: "/ar/projects/diamond-marin", at: 0 }], country: "SA", tz: "Asia/Riyadh" };
  const whatsapp = [{ action: "whatsapp", target: null }];
  assert.equal(classifyVisit({ ...base, actions: whatsapp }).verdict, "real");
  assert.equal(classifyVisit({ ...base, automated: "same-page burst", actions: whatsapp }).verdict, "real");
  assert.equal(classifyVisit({ ...base, webdriver: true, actions: whatsapp }).verdict, "bot");
  assert.equal(classifyVisit({ ...base, automated: "data-center town", actions: whatsapp }).verdict, "bot");
  assert.equal(classifyVisit({ ...base, screen: "2000x2000", actions: whatsapp }).verdict, "bot");
  const reading = [{ path: "/", active: 40, scroll: 80, interactions: 6 }];
  assert.equal(classifyVisit({ ...base, screen: "2000x2000", engagement: reading }).verdict, "bot");
  assert.equal(classifyVisit({ ...base, screen: "412x915", engagement: reading }).verdict, "real");
  assert.equal(classifyVisit({ ...base, webdriver: true }).verdict, "bot");
  assert.equal(classifyVisit(base).verdict, "pending");
  assert.equal(classifyVisit({ ...base, engagement: [{ path: "/", active: 40, scroll: 80, interactions: 6 }] }).verdict, "real");
  const fast = { ...base, pages: [0, 1, 1, 2].map((at, i) => ({ path: `/p${i}`, at })), tz: "UTC", engagement: [{ path: "/", active: 1, scroll: 0, interactions: 0 }] };
  assert.equal(classifyVisit(fast).verdict, "bot");
  const intent = visitIntent({ ...base, pages: [{ path: "/ar/projects/diamond-marin", at: 0 }, { path: "/ar/contact", at: 60 }] }, "real");
  assert.equal(intent.level, "high");
});

test("migration 0018: profile, engagement keeps the larger values, insight and report", async () => {
  const db = await database();
  const s = randomUUID();
  await q(db, "select public.record_visit_state($1, '/ar/projects/diamond-marin', 'ar', 'google.com', 'SA', 'Riyadh')", [s]);
  await q(db, "select public.save_visit_profile($1, 'iOS', 'Safari', 'Asia/Riyadh', '390x844', false)", [s]);
  // No profile for a session that has no page view.
  await q(db, "select public.save_visit_profile(gen_random_uuid(), 'iOS', 'Safari', 'Asia/Riyadh', '390x844', false)");
  assert.equal((await q(db, "select count(*)::int as n from public.visitor_profiles"))[0].n, 1);

  const insight = (await q(db, "select public.record_visit_engagement($1, 'v1', '/ar/projects/diamond-marin', 40, 80, 12) as r", [s]))[0].r;
  assert.equal(insight.profile.os, "iOS");
  assert.equal(insight.pages.length, 1);
  await q(db, "select public.record_visit_engagement($1, 'v1', '/ar/projects/diamond-marin', 5, 10, 1)", [s]);
  assert.deepEqual(await q(db, "select active_seconds, scroll_pct, interactions from public.visitor_engagement"), [{ active_seconds: 40, scroll_pct: 80, interactions: 12 }]);
  assert.equal((await q(db, "select public.record_visit_engagement(gen_random_uuid(), 'v1', '/', 1, 1, 1) as r"))[0].r, null);

  assert.deepEqual((await q(db, "select public.visit_report('nope', 24) as r"))[0].r, { error: "forbidden" });
  const report = (await q(db, "select public.visit_report($1, 24) as r", [SECRET]))[0].r;
  assert.equal(report.length, 1);
  assert.equal(report[0].session_id, s);
  assert.equal(report[0].engagement[0].scroll, 80);

  // Nobody reads the tables directly; anon may only call the functions.
  await db.exec("set role anon");
  await assert.rejects(db.query("select * from public.visitor_engagement"), /permission denied/);
  await db.query("select public.visit_insight($1)", [s]);
  await db.exec("reset role");
  await q(db, "select public.purge_old_visitor_events()");
  await db.close();
});

test("visit report: people, unsure and automated, within Telegram's limit", () => {
  const row = (over) => ({
    session_id: randomUUID(),
    started: 1_790_000_000,
    campaign: null,
    device: "mobile",
    profile: { os: "iOS", browser: "Safari", tz: "Asia/Riyadh", screen: "390x844", webdriver: false },
    pages: [{ path: "/ar/projects/diamond-marin", at: 0 }, { path: "/ar/contact", at: 90 }],
    engagement: [{ path: "/ar/projects/diamond-marin", active: 60, scroll: 90, interactions: 8 }],
    actions: [],
    landing: { path: "/ar/projects/diamond-marin", locale: "ar", referrer: "google.com", country: "SA", city: "Riyadh" },
    seconds: 90,
    ...over
  });
  const rows = [
    row({ actions: [{ action: "whatsapp", target: "diamond-marin" }] }),
    row({ started: 1_790_001_000, landing: { path: "/en", locale: "en", referrer: null, country: "IE", city: "Clonee" }, engagement: [], pages: [{ path: "/en", at: 0 }] }),
    row({ started: 1_790_002_000, engagement: [], pages: [{ path: "/fr", at: 0 }], landing: { path: "/fr", locale: "fr", referrer: null, country: "FR", city: "Paris" } }),
    // A new tab opened from the site isn't a visitor.
    row({ started: 1_790_003_000, landing: { path: "/ar/contact", locale: "ar", referrer: "/ar/projects", country: "SA", city: "Riyadh" } })
  ];
  const read = readVisits(rows);
  assert.deepEqual(read.map((r) => r.verdict), ["real", "bot", "unsure"]);
  const text = visitReportMessage(read, "https://www.hadararealestate.com/ar/admin/stats");
  assert.match(text, /حضارة للعقار — تحليل زوار آخر 24 ساعة/);
  assert.match(text, /🟢 حقيقية 1 · 🟡 غير مؤكدة 1 · 🔴 آلية 1/);
  assert.match(text, /الرياض|Riyadh/);
  const many = readVisits(Array.from({ length: 300 }, (_, i) => row({ started: 1_790_000_000 + i * 60, pages: Array.from({ length: 30 }, (_, j) => ({ path: `/ar/projects/p-${j}`, at: j * 30 })) })));
  assert.ok(visitReportMessage(many, "https://x.test/ar/admin/stats").length <= 4000);
});

test("the alert gets the device and verdict, and an engagement report updates it", async () => {
  const db = await database();
  const telegram = fakeServices(db);
  const v = view();
  await recordVisit(v, RIYADH, ORIGIN, quiet);
  assert.deepEqual(telegram.map((m) => m.method), ["sendMessage"]);
  assert.match(telegram[0].text, /🖥️ الجهاز: .*iOS · Safari/);
  assert.match(telegram[0].text, /⏳/);

  telegram.length = 0;
  const response = await POST(
    new Request(`${ORIGIN}/api/track`, {
      method: "POST",
      headers: { "content-type": "application/json", "user-agent": "Mozilla/5.0 (iPhone)" },
      body: JSON.stringify({ type: "engagement", sessionId: v.sessionId, viewId: "view-0001", path: v.path, active: 35, scroll: 75, interactions: 7, view: v })
    })
  );
  assert.equal(response.status, 204);
  await until(() => telegram.length > 0);
  assert.equal(telegram[0].method, "editMessageText");
  assert.equal(telegram[0].message_id, 100);
  assert.match(telegram[0].text, /🟢 حقيقي على الأرجح/);
  assert.deepEqual(await q(db, "select active_seconds, scroll_pct, interactions from public.visitor_engagement"), [{ active_seconds: 35, scroll_pct: 75, interactions: 7 }]);
  await db.close();
});

test("a browser that reports automation (navigator.webdriver) gets no alert, the visit is still saved", async () => {
  const db = await database();
  const telegram = fakeServices(db);
  const v = view({ webdriver: true, os: "Linux", browser: "Chrome", device: "desktop" });
  await recordVisit(v, RIYADH, ORIGIN, quiet);
  assert.equal(telegram.length, 0);
  assert.equal((await q(db, "select count(*)::int as n from visitor_events where session_id = $1", [v.sessionId]))[0].n, 1);
  assert.deepEqual(await q(db, "select os, webdriver from visitor_profiles where session_id = $1", [v.sessionId]), [{ os: "Linux", webdriver: true }]);
  await db.close();
});

test("classifyVisit: the US and China need steady human use (0035)", () => {
  const one = [{ path: "/", at: 0 }];
  assert.equal(classifyVisit({ pages: one, country: "US", tz: "America/Los_Angeles" }).verdict, "bot");
  assert.equal(classifyVisit({ pages: one, country: "CN", tz: "Asia/Shanghai", engagement: [{ path: "/", active: 0, scroll: 20, interactions: 1 }], actions: [{ action: "form_start", target: null }] }).verdict, "bot");
  assert.equal(classifyVisit({ pages: one, country: "SG", tz: "Asia/Shanghai" }).verdict, "bot");
  assert.equal(classifyVisit({ pages: one, country: "US", tz: "Europe/Moscow", referrer: "facebook.com", engagement: [{ path: "/", active: 42, scroll: 14, interactions: 2 }] }).verdict === "bot", false);
  assert.equal(classifyVisit({ pages: one, country: "US", actions: [{ action: "whatsapp", target: null }] }).verdict, "real");
  assert.equal(classifyVisit({ pages: one, country: "TR", tz: "Europe/Istanbul" }).verdict, "pending");
});

const engagement = (v, over = {}) =>
  POST(
    new Request(`${ORIGIN}/api/track`, {
      method: "POST",
      headers: { "content-type": "application/json", "user-agent": "Mozilla/5.0 (iPhone)" },
      body: JSON.stringify({ type: "engagement", sessionId: v.sessionId, viewId: "view-0001", path: v.path, active: 0, scroll: 0, interactions: 0, view: v, ...over })
    })
  );

test("alertHold: the US, China and Meta's 2000x2000 check wait, everyone else is sent at once", () => {
  assert.equal(alertHold({ country: "US", tz: "America/Chicago", screen: "390x844" }), "US or China");
  assert.equal(alertHold({ country: "CN" }), "US or China");
  assert.equal(alertHold({ country: "SG", tz: "Asia/Shanghai" }), "US or China");
  assert.equal(alertHold({ country: "IE", screen: "2000x2000" }), "2000x2000 screen");
  assert.equal(alertHold({ country: "SA", tz: "Asia/Riyadh", screen: "390x844" }), null);
});

test("a US visit gets no alert while it looks automated, and its alert goes out once it shows a person", async () => {
  const db = await database();
  const telegram = fakeServices(db);
  const v = view({ tz: "America/Chicago" });
  const us = { country: "US", city: "Chicago" };
  await recordVisit(v, us, ORIGIN, quiet);
  assert.equal(telegram.length, 0);
  // No use yet: still nothing, and a later page (even the contact page) adds no edit or 🔥.
  assert.equal((await engagement(v, { active: 3 })).status, 204);
  await new Promise((resolve) => setTimeout(resolve, 150));
  await recordVisit({ ...v, path: "/ar/contact", referrer: v.path }, us, ORIGIN, quiet);
  assert.equal(telegram.length, 0);
  // Steady touches and reading: the alert is sent now, once, with the verdict.
  const contact = { ...v, path: "/ar/contact", viewId: "view-0002" };
  assert.equal((await engagement(contact, { viewId: "view-0002", active: 40, scroll: 70, interactions: 9 })).status, 204);
  await until(() => telegram.length > 0);
  assert.deepEqual(telegram.map((m) => m.method), ["sendMessage"]);
  assert.match(telegram[0].text, /🟢|🟡/);
  assert.deepEqual(await q(db, "select message_id::int as m from visitor_alerts where session_id = $1", [v.sessionId]), [{ m: telegram[0].message_id ?? 100 }]);
  // From now on it is a normal alert: the next report edits it.
  telegram.length = 0;
  await engagement(contact, { viewId: "view-0002", active: 60, scroll: 90, interactions: 12 });
  await until(() => telegram.length > 0);
  assert.equal(telegram[0].method, "editMessageText");
  await db.close();
});

test("a visit caught in a same-page burst gets its alert once it reads as real, the silent one never", async () => {
  const db = await database();
  const telegram = fakeServices(db);
  // Meta's link preview and the person who shared the link open /links within seconds.
  const person = view({ path: "/links", tz: "Europe/Istanbul", referrer: "instagram.com" });
  const preview = view({ path: "/links", tz: "Europe/Istanbul", referrer: "instagram.com" });
  const istanbul = { country: "TR", city: "Istanbul" };
  await Promise.all([person, preview].map((v) => recordVisit(v, istanbul, ORIGIN, { settleMs: 300 })));
  assert.equal(telegram.length, 0);
  // The preview does nothing: still no alert.
  assert.equal((await engagement(preview, { active: 2 })).status, 204);
  await new Promise((resolve) => setTimeout(resolve, 150));
  assert.equal(telegram.length, 0);
  // Limited use is not enough for a burst visit.
  assert.equal((await engagement(person, { active: 8, interactions: 1 })).status, 204);
  await new Promise((resolve) => setTimeout(resolve, 150));
  assert.equal(telegram.length, 0);
  // The person touches, scrolls and reads: the alert goes out, once.
  assert.equal((await engagement(person, { active: 30, scroll: 80, interactions: 6 })).status, 204);
  await until(() => telegram.length > 0);
  assert.deepEqual(telegram.map((m) => m.method), ["sendMessage"]);
  assert.match(telegram[0].text, /🟢/);
  // From now on a later page edits the alert and the contact page sends 🔥.
  telegram.length = 0;
  await recordVisit({ ...person, path: "/ar/contact", referrer: person.path }, istanbul, ORIGIN, quiet);
  assert.deepEqual(telegram.map((m) => m.method), ["editMessageText", "sendMessage"]);
  assert.match(telegram[1].text, /🔥/);
  await db.close();
});

test("Meta's 2000x2000 check never gets an alert, whatever it does", async () => {
  const db = await database();
  const telegram = fakeServices(db);
  const v = view({ screen: "2000x2000", device: "desktop", tz: "Europe/Dublin" });
  await recordVisit(v, { country: "IE", city: "Dublin" }, ORIGIN, quiet);
  await engagement(v, { active: 40, scroll: 90, interactions: 9 });
  await new Promise((resolve) => setTimeout(resolve, 150));
  assert.equal(telegram.length, 0);
  await db.close();
});

test("isTallDesktop and classifyVisit: the tall desktop crawler needs steady human use (0036)", () => {
  for (const sc of ["1292x1188", "1292x1126", "1372x1286", "1219x1056"]) assert.equal(isTallDesktop(sc), true, sc);
  for (const sc of ["1440x900", "1920x1080", "1366x1024", "1376x1032", "1024x1366", "390x844", "2000x2000", "", null]) assert.equal(isTallDesktop(sc), false, String(sc));
  const one = [{ path: "/", at: 0 }];
  assert.equal(classifyVisit({ pages: one, country: "HK", tz: "Asia/Hong_Kong", screen: "1292x1188" }).verdict, "bot");
  assert.equal(classifyVisit({ pages: one, country: "SG", screen: "1336x1176", engagement: [{ path: "/", active: 0, scroll: 0, interactions: 0 }] }).verdict, "bot");
  assert.equal(classifyVisit({ pages: one, country: "MX", screen: "1301x1223", actions: [{ action: "whatsapp", target: null }] }).verdict, "real");
  assert.equal(classifyVisit({ pages: one, country: "TR", screen: "1300x1200", engagement: [{ path: "/", active: 40, scroll: 60, interactions: 5 }] }).verdict === "bot", false);
  assert.equal(classifyVisit({ pages: one, country: "TR", tz: "Europe/Istanbul", screen: "1440x900" }).verdict, "pending");
  assert.equal(alertHold({ country: "HK", tz: "Asia/Hong_Kong", screen: "1292x1188" }), "tall desktop screen");
  assert.equal(alertHold({ country: "TR", tz: "Europe/Istanbul", screen: "1440x900" }), null);
});

test("isServerDesktop and classifyVisit: server-like desktops need steady human use (0044)", () => {
  const desk = (o) => ({ device: "desktop", ...o });
  assert.equal(isServerDesktop(desk({ os: "Windows", tz: "America/New_York", country: "GB", screen: "1920x1080" })), true);
  assert.equal(isServerDesktop(desk({ os: "Linux", screen: "1600x1200", tz: "Europe/Berlin", country: "DE" })), true);
  assert.equal(isServerDesktop(desk({ screen: "800x600", tz: "Europe/Moscow", country: "NL" })), true);
  assert.equal(isServerDesktop(desk({ tz: "UTC", screen: "1366x768", country: "NL" })), true);
  assert.equal(isServerDesktop({ device: "mobile", tz: "UTC", country: "QA" }), false);
  assert.equal(isServerDesktop(desk({ tz: "America/Toronto", country: "CA" })), false);
  assert.equal(isServerDesktop(desk({ os: "Linux", screen: "1920x1080", tz: "Europe/Berlin", country: "DE" })), false);
  assert.equal(isServerDesktop(desk({ os: "macOS", screen: "1440x900", tz: "Europe/Istanbul", country: "TR" })), false);
  const one = [{ path: "/", at: 0 }];
  const idle = [{ path: "/", active: 15, scroll: 14, interactions: 0 }];
  assert.equal(classifyVisit(desk({ pages: one, os: "Windows", tz: "America/New_York", country: "GB", screen: "1920x1080", engagement: idle })).verdict, "bot");
  assert.equal(classifyVisit(desk({ pages: one, os: "Linux", screen: "1600x1200", tz: "Europe/Berlin", country: "DE", engagement: [{ path: "/", active: 6, scroll: 15, interactions: 1 }] })).verdict, "bot");
  assert.equal(classifyVisit(desk({ pages: one, os: "Windows", tz: "UTC", country: "GB", screen: "1920x1080", engagement: [{ path: "/", active: 26, scroll: 40, interactions: 4 }] })).verdict === "bot", false);
  assert.equal(classifyVisit(desk({ pages: one, os: "Windows", tz: "America/New_York", country: "IE", actions: [{ action: "whatsapp", target: null }] })).verdict, "real");
  assert.equal(alertHold({ country: "GB", tz: "America/New_York", screen: "1920x1080", device: "desktop", os: "Windows" }), "server-like desktop");
  assert.equal(alertHold({ country: "QA", tz: "UTC", screen: "390x844", device: "mobile", os: "iOS" }), null);
});

test("isContactProbe and classifyVisit: direct desktop visits to the contact page (0046)", () => {
  const probe = { device: "desktop", os: "Windows", country: "BR", tz: "America/New_York", screen: "1920x1080", referrer: null };
  const contact = [{ path: "/contact", at: 0 }];
  // Nothing reported: automated, and its Telegram alert waits.
  assert.equal(classifyVisit({ ...probe, pages: contact }).verdict, "bot");
  assert.equal(classifyVisit({ ...probe, country: "TH", tz: "Asia/Bangkok", pages: [{ path: "/ar/contact", at: 0 }] }).verdict, "bot");
  assert.equal(alertHold({ ...probe, country: "TH", tz: "Asia/Bangkok", landingPath: "/contact" }), "direct desktop visit to the contact page");
  assert.equal(alertHold({ ...probe, country: "TH", tz: "Asia/Bangkok", pages: [{ path: "/fa/contact", at: 0 }] }), "direct desktop visit to the contact page");
  // A person who reads or touches the page, or contacts us, is not.
  assert.notEqual(classifyVisit({ ...probe, country: "TH", tz: "Asia/Bangkok", pages: contact, engagement: [{ path: "/contact", active: 30, scroll: 60, interactions: 6 }] }).verdict, "bot");
  assert.equal(classifyVisit({ ...probe, pages: contact, actions: [{ action: "form_sent", target: "contact" }] }).verdict, "real");
  // Other pages are held as a direct desktop visit (0048); phones, a referrer or a campaign are not concerned.
  assert.equal(alertHold({ ...probe, country: "TH", tz: "Asia/Bangkok", landingPath: "/projects" }), "direct desktop visit");
  assert.equal(alertHold({ ...probe, country: "TH", tz: "Asia/Bangkok", landingPath: "/contact", referrer: "google.com" }), null);
  assert.equal(alertHold({ ...probe, country: "TH", tz: "Asia/Bangkok", landingPath: "/contact", campaign: "utm_source=facebook" }), null);
  assert.equal(alertHold({ country: "TR", tz: "Europe/Istanbul", screen: "390x844", device: "mobile", os: "iOS", landingPath: "/ar/contact" }), null);
  assert.equal(alertHold({ ...probe, country: "TH", tz: "Asia/Bangkok", landingPath: "/contact-us" }), "direct desktop visit");
});

test("isSilentDesktop, isOddScreen and classifyVisit: direct desktop visits and 480x720 screens (0048)", () => {
  const silent = { device: "desktop", os: "Windows", country: "VN", tz: "Asia/Singapore", screen: "1920x1080", referrer: null };
  const article = [{ path: "/blog/sisli-district-guide", at: 0 }];
  // One page, nothing reported, nothing pressed: automated, and the alert waits.
  assert.equal(isSilentDesktop(silent), true);
  assert.equal(classifyVisit({ ...silent, pages: article }).verdict, "bot");
  assert.equal(alertHold({ ...silent, landingPath: article[0].path }), "direct desktop visit");
  // A person who reads or touches the page, opens a second page or contacts us is not.
  assert.notEqual(classifyVisit({ ...silent, pages: article, engagement: [{ path: article[0].path, active: 40, scroll: 70, interactions: 5 }] }).verdict, "bot");
  assert.notEqual(classifyVisit({ ...silent, country: "TR", tz: "Europe/Istanbul", pages: [{ path: "/", at: 0 }, { path: "/projects", at: 40 }] }).verdict, "bot");
  assert.equal(classifyVisit({ ...silent, pages: article, actions: [{ action: "whatsapp", target: null }] }).verdict, "real");
  // Phones, a referrer or a campaign are not concerned.
  assert.equal(isSilentDesktop({ ...silent, referrer: "google.com" }), false);
  assert.equal(isSilentDesktop({ ...silent, campaign: "utm_source=linkedin" }), false);
  assert.equal(isSilentDesktop({ device: "mobile", os: "iOS" }), false);
  assert.equal(alertHold({ country: "TR", tz: "Europe/Istanbul", screen: "390x844", device: "mobile", os: "iOS", landingPath: "/" }), null);
  // 480x720: automated unless the visitor contacts us.
  const odd = { device: "mobile", os: "iOS", country: "QA", tz: "Asia/Qatar", screen: "480x720", referrer: null };
  const browse = [{ path: "/", at: 0 }, { path: "/projects", at: 12 }, { path: "/about", at: 30 }];
  assert.equal(isOddScreen("480x720"), true);
  assert.equal(isOddScreen("390x844"), false);
  assert.equal(classifyVisit({ ...odd, pages: browse, engagement: [{ path: "/about", active: 26, scroll: 97, interactions: 3 }] }).verdict, "bot");
  assert.equal(classifyVisit({ ...odd, pages: browse, actions: [{ action: "whatsapp", target: null }] }).verdict, "real");
  assert.equal(alertHold({ ...odd, landingPath: "/" }), "480x720 screen");
});
