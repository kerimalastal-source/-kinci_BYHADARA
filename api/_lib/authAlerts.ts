// Telegram alert for every sign-in to an account on the site (in practice the admin's: sign-ups
// are closed). The browser reports the step (password accepted, code verified, two-step
// verification switched on) with the user's own token; the server asks Supabase who the token
// belongs to and reads its assurance level from it, so the alert says what really happened.
// A sign-in made straight against Supabase's API (not through the site) does not pass here:
// two-step verification is what stops that one (supabase/migrations/0045).
import { escapeHtml, sendTelegram } from "./telegram.js";
import { deviceLabel, parseUserAgent } from "./visitInsights.js";
import { placeOf } from "./visitAlerts.js";

export type AuthEvent = "signin" | "mfa" | "enrolled";

export interface AuthFacts {
  email: string | null;
  /** The token's assurance level: aal2 = password + code. */
  aal: string | null;
  /** The account has a verified authenticator app. */
  mfaOn: boolean;
  event: AuthEvent;
  city: string | null;
  country: string | null;
  userAgent: string | null;
  at: Date;
}

const EVENTS = new Set<AuthEvent>(["signin", "mfa", "enrolled"]);

export function parseAuthEvent(value: unknown): AuthEvent | null {
  return typeof value === "string" && EVENTS.has(value as AuthEvent) ? (value as AuthEvent) : null;
}

/** The token's payload (already checked by Supabase before this is read). */
export function tokenClaims(token: string): Record<string, unknown> {
  try {
    const part = token.split(".")[1] ?? "";
    return JSON.parse(Buffer.from(part.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8"));
  } catch {
    return {};
  }
}

function statusLine(f: AuthFacts): string {
  if (f.event === "enrolled") return "🛡️ تم تفعيل التحقق بخطوتين على الحساب";
  if (f.aal === "aal2") return "✅ دخول مكتمل: كلمة السر + رمز التحقق";
  if (f.mfaOn) return "⏳ كلمة السر صحيحة، وبانتظار رمز التحقق";
  return "⚠️ دخول بكلمة السر فقط (التحقق بخطوتين غير مفعّل)";
}

export function authAlertMessage(f: AuthFacts): string {
  const { os, browser } = parseUserAgent(f.userAgent);
  const device = deviceLabel({ os, browser });
  const when = new Intl.DateTimeFormat("ar", {
    timeZone: "Europe/Istanbul",
    day: "numeric",
    month: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    numberingSystem: "latn"
  }).format(f.at);
  const lines = [
    "🔐 <b>حضارة للعقار — دخول إلى حساب الموقع</b>",
    statusLine(f),
    `👤 الحساب: ${escapeHtml(f.email ?? "غير معروف")}`,
    `📍 من وين: ${escapeHtml(placeOf(f.city, f.country))}`
  ];
  if (device) lines.push(`🖥️ الجهاز: ${escapeHtml(device)}`);
  lines.push(`🕐 الوقت: ⁦${escapeHtml(when)}⁩ (إسطنبول)`);
  if (f.event !== "enrolled") lines.push("", "إذا ما كان هاد إنت: غيّر كلمة السر فوراً وخبّر فريق الموقع.");
  return lines.join("\n");
}

function supabaseConfig(): { url: string; key: string } | null {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;
  return url && key ? { url: url.replace(/\/$/, ""), key } : null;
}

interface SupabaseUser {
  email?: string;
  factors?: { factor_type?: string; status?: string }[];
}

/** Who the token belongs to, asked of Supabase itself (a made-up token gets null). */
export async function tokenUser(token: string, fetcher: typeof fetch = fetch): Promise<SupabaseUser | null> {
  const config = supabaseConfig();
  if (!config || !token) return null;
  try {
    const res = await fetcher(`${config.url}/auth/v1/user`, {
      headers: { apikey: config.key, Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(5000)
    });
    return res.ok ? ((await res.json()) as SupabaseUser) : null;
  } catch {
    return null;
  }
}

function readCity(raw: string | null): string | null {
  if (!raw) return null;
  try {
    return decodeURIComponent(raw).slice(0, 100);
  } catch {
    return raw.slice(0, 100);
  }
}

/** POST /api/telegram-setup with {action: "auth-event", event}: 204 once the alert is out. */
export async function handleAuthEvent(
  request: Request,
  body: Record<string, unknown>,
  deps: { fetcher?: typeof fetch; send?: (html: string) => Promise<unknown>; now?: Date } = {}
): Promise<Response> {
  const event = parseAuthEvent(body.event);
  const token = (request.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!event || !token) return new Response(null, { status: 400 });
  const user = await tokenUser(token, deps.fetcher);
  if (!user) return new Response(null, { status: 401 });

  const claims = tokenClaims(token);
  const country = request.headers.get("x-vercel-ip-country");
  const facts: AuthFacts = {
    email: user.email ?? null,
    aal: typeof claims.aal === "string" ? claims.aal : null,
    mfaOn: (user.factors ?? []).some((f) => f.factor_type === "totp" && f.status === "verified"),
    event,
    city: readCity(request.headers.get("x-vercel-ip-city")),
    country: country && /^[A-Z]{2}$/.test(country) ? country : null,
    userAgent: request.headers.get("user-agent"),
    at: deps.now ?? new Date()
  };
  // "Switched on" only once the account really has a verified app.
  if (event === "enrolled" && !facts.mfaOn) return new Response(null, { status: 409 });
  await (deps.send ?? sendTelegram)(authAlertMessage(facts));
  return new Response(null, { status: 204 });
}
