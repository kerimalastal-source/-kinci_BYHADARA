// Two-step verification for the admin (supabase/migrations/0045) and the sign-in alert on
// Telegram (api/_lib/authAlerts.ts). Run with `npm test`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { authAlertMessage, handleAuthEvent, parseAuthEvent, tokenClaims } from "../.test-build/_lib/authAlerts.js";

const MIGRATION = readFileSync(new URL("../supabase/migrations/0045_admin_mfa.sql", import.meta.url), "utf8");
const ADMIN = "11111111-1111-1111-1111-111111111111";
const SELLER = "22222222-2222-2222-2222-222222222222";

async function database({ withFactors = true } = {}) {
  const db = new PGlite();
  await db.exec(`create schema auth;
    create table auth.session (uid uuid, aal text);
    insert into auth.session values (null, null);
    create function auth.uid() returns uuid language sql as 'select uid from auth.session';
    create function auth.jwt() returns jsonb language sql as $$select jsonb_build_object('aal', aal) from auth.session$$;
    create table public.profiles (id uuid primary key, role text);
    insert into public.profiles values ('${ADMIN}', 'admin'), ('${SELLER}', 'seller');
    create function public.is_admin() returns boolean language sql stable security definer set search_path = public as $$
      select exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin') $$;`);
  if (withFactors) await db.exec(`create table auth.mfa_factors (user_id uuid, status text);`);
  await db.exec(MIGRATION);
  await db.exec(MIGRATION); // twice changes nothing
  return db;
}

const as = (db, uid, aal) => db.query("update auth.session set uid = $1, aal = $2", [uid, aal]);
const isAdmin = async (db) => (await db.query("select public.is_admin() as a")).rows[0].a;

test("0045: an admin without an app keeps working; with one, only after the code", async () => {
  const db = await database();
  await as(db, ADMIN, "aal1");
  assert.equal(await isAdmin(db), true, "no app yet: password session is admin (nobody locked out)");

  await db.query("insert into auth.mfa_factors values ($1, 'unverified')", [ADMIN]);
  assert.equal(await isAdmin(db), true, "a half-finished setup changes nothing");

  await db.query("update auth.mfa_factors set status = 'verified'");
  assert.equal(await isAdmin(db), false, "app on: password alone is not admin");
  await as(db, ADMIN, null);
  assert.equal(await isAdmin(db), false, "no aal claim counts as aal1");
  await as(db, ADMIN, "aal2");
  assert.equal(await isAdmin(db), true, "password + code: admin");

  await as(db, SELLER, "aal2");
  assert.equal(await isAdmin(db), false, "a seller is never admin");
  await as(db, null, null);
  assert.equal(await isAdmin(db), false, "anonymous is never admin");
});

test("0045: skipped where auth.mfa_factors does not exist (test databases)", async () => {
  const db = await database({ withFactors: false });
  await as(db, ADMIN, "aal1");
  assert.equal(await isAdmin(db), true);
  const def = (await db.query("select pg_get_functiondef('public.is_admin()'::regprocedure) d")).rows[0].d;
  assert.match(def, /LANGUAGE sql/);
});

const token = (claims) => `x.${Buffer.from(JSON.stringify(claims)).toString("base64url")}.y`;
const base = { email: "owner@example.com", city: "Istanbul", country: "TR", userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0", at: new Date("2026-12-06T14:28:00Z") };

test("authAlertMessage: says which step happened, where and on what", () => {
  const pending = authAlertMessage({ ...base, aal: "aal1", mfaOn: true, event: "signin" });
  assert.match(pending, /بانتظار رمز التحقق/);
  assert.match(pending, /owner@example\.com/);
  assert.match(pending, /Istanbul/);
  assert.match(pending, /Windows/);
  assert.match(pending, /17:28/);
  assert.match(authAlertMessage({ ...base, aal: "aal2", mfaOn: true, event: "mfa" }), /دخول مكتمل/);
  assert.match(authAlertMessage({ ...base, aal: "aal1", mfaOn: false, event: "signin" }), /تسجيل دخول بكلمة السر/);
  const on = authAlertMessage({ ...base, aal: "aal2", mfaOn: true, event: "enrolled" });
  assert.match(on, /تم تفعيل التحقق بخطوتين/);
  assert.doesNotMatch(on, /غيّر كلمة السر/);
  assert.match(authAlertMessage({ ...base, email: "<b>x</b>", aal: "aal1", mfaOn: false, event: "signin" }), /&lt;b&gt;x&lt;\/b&gt;/);
});

test("parseAuthEvent / tokenClaims", () => {
  assert.equal(parseAuthEvent("signin"), "signin");
  assert.equal(parseAuthEvent("delete"), null);
  assert.equal(parseAuthEvent(3), null);
  assert.equal(tokenClaims(token({ aal: "aal2" })).aal, "aal2");
  assert.deepEqual(tokenClaims("garbage"), {});
});

test("handleAuthEvent: only a token Supabase accepts sends an alert", async () => {
  process.env.VITE_SUPABASE_URL = "https://x.supabase.co";
  process.env.VITE_SUPABASE_ANON_KEY = "anon";
  const sent = [];
  const send = async (html) => sent.push(html);
  const user = { email: "owner@example.com", factors: [{ factor_type: "totp", status: "verified" }] };
  const ok = async (url, init) => {
    assert.equal(url, "https://x.supabase.co/auth/v1/user");
    assert.match(init.headers.Authorization, /^Bearer x\./);
    return new Response(JSON.stringify(user), { status: 200 });
  };
  const req = (auth, headers = {}) =>
    new Request("https://site/api/telegram-setup", { method: "POST", headers: { ...(auth ? { authorization: `Bearer ${auth}` } : {}), ...headers } });

  let res = await handleAuthEvent(req(token({ aal: "aal1" }), { "x-vercel-ip-country": "TR", "x-vercel-ip-city": "Istanbul" }), { event: "signin" }, { fetcher: ok, send });
  assert.equal(res.status, 204);
  assert.equal(sent.length, 1);
  assert.match(sent[0], /بانتظار رمز التحقق/);
  assert.match(sent[0], /تركيا/);

  res = await handleAuthEvent(req(token({ aal: "aal1" })), { event: "signin" }, { fetcher: async () => new Response("{}", { status: 401 }), send });
  assert.equal(res.status, 401, "made-up token");
  res = await handleAuthEvent(req(null), { event: "signin" }, { fetcher: ok, send });
  assert.equal(res.status, 400, "no token");
  res = await handleAuthEvent(req(token({})), { event: "hack" }, { fetcher: ok, send });
  assert.equal(res.status, 400, "unknown event");

  const noApp = async () => new Response(JSON.stringify({ email: "owner@example.com", factors: [] }), { status: 200 });
  res = await handleAuthEvent(req(token({ aal: "aal1" })), { event: "enrolled" }, { fetcher: noApp, send });
  assert.equal(res.status, 409, "'switched on' needs a verified app");
  assert.equal(sent.length, 1);
});
