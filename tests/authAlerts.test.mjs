// Telegram alert for every sign-in to an account on the site (api/_lib/authAlerts.ts).
// Run with `npm test`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { authAlertMessage, handleAuthEvent, parseAuthEvent, tokenClaims } from "../.test-build/_lib/authAlerts.js";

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
