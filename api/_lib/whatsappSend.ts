// Replying on WhatsApp from the admin panel (the customer's record on /admin/customers): the
// team types a message and it is sent from the company number through the WhatsApp Cloud API,
// then written to the customer's activity log as "رسالة من الفريق: …" (like replies typed in the
// WhatsApp Business app on the phone, migration 0043).
//
// Only a person on the team sends, one message at a time; nothing is sent automatically.
// WhatsApp allows a free-form message only within 24 hours of the customer's last message
// (the customer service window); after that only an approved template can be sent, which this
// does not do. The window is checked here against the customer's own WhatsApp messages in
// crm_activities (kind 'whatsapp', written by the webhook: created_by null, not from_team).
//
// Settings (Vercel, Production):
//   WHATSAPP_SEND_TOKEN      a Meta system user token with whatsapp_business_messaging for the
//                            company WABA (Sensitive; never in code)
//   WHATSAPP_SEND_PHONE_ID   optional: the sending number's phone_number_id; otherwise the first
//                            id in WHATSAPP_PHONE_NUMBER_ID

const GRAPH = "https://graph.facebook.com/v21.0";
export const WINDOW_MS = 24 * 60 * 60 * 1000;
export const MAX_TEXT = 1000;
/** How a team reply is written in the activity log (same words as the phone app's echoes). */
export const TEAM_PREFIX = "رسالة من الفريق: ";

export interface SendInput {
  leadId: string;
  text: string;
  /** The customer's number as the page shows it, used only when their pipeline row has none. */
  phone?: string;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function parseSendInput(body: unknown): SendInput | null {
  const b = body as { leadId?: unknown; text?: unknown; phone?: unknown } | null;
  const leadId = typeof b?.leadId === "string" ? b.leadId.trim() : "";
  const text = typeof b?.text === "string" ? b.text.replace(/\r\n/g, "\n").trim() : "";
  if (!UUID.test(leadId) || !text || text.length > MAX_TEXT) return null;
  const phone = typeof b?.phone === "string" ? b.phone.replace(/\D/g, "").slice(0, 20) : "";
  return phone ? { leadId, text, phone } : { leadId, text };
}

/** The phone number id to send from. */
export function sendPhoneId(env: Record<string, string | undefined>): string {
  const explicit = (env.WHATSAPP_SEND_PHONE_ID ?? "").trim();
  if (explicit) return explicit;
  return (env.WHATSAPP_PHONE_NUMBER_ID ?? "").split(",").map((s) => s.trim()).filter(Boolean)[0] ?? "";
}

export type SendResult =
  | { ok: true; at: string; messageId: string; logged: boolean }
  | { ok: false; error: "lead" | "phone" | "window" | "meta" | "failed"; detail?: string; lastAt?: string };

export interface SendDeps {
  fetch: typeof fetch;
  token: string;
  phoneId: string;
  /** A REST call to Supabase as the signed-in admin (row-level security applies). */
  rest: (path: string, init: { method: "GET" | "POST"; body?: unknown; prefer?: string }) => Promise<{ status: number; data: unknown }>;
  now?: number;
}

/** Sends `text` to the customer of `leadId`, if their last WhatsApp message is under 24 hours old. */
export async function sendWhatsAppReply(input: SendInput, deps: SendDeps): Promise<SendResult> {
  const now = deps.now ?? Date.now();
  const lead = await deps.rest(`crm_leads?id=eq.${input.leadId}&select=id,phone`, { method: "GET" });
  const row = Array.isArray(lead.data) ? (lead.data[0] as { phone?: string | null } | undefined) : undefined;
  if (lead.status !== 200 || !row) return { ok: false, error: "lead" };
  const to = String(row.phone || input.phone || "").replace(/\D/g, "");
  if (to.length < 8 || to.length > 15) return { ok: false, error: "phone" };

  // The customer's own last WhatsApp message (the webhook writes it with no author).
  const last = await deps.rest(
    `crm_activities?lead_id=eq.${input.leadId}&kind=eq.whatsapp&created_by=is.null&from_team=is.false&select=happened_at&order=happened_at.desc&limit=1`,
    { method: "GET" }
  );
  const lastAt = Array.isArray(last.data) ? String((last.data[0] as { happened_at?: string } | undefined)?.happened_at ?? "") : "";
  if (last.status !== 200) return { ok: false, error: "failed", detail: `activities ${last.status}` };
  if (!lastAt || now - Date.parse(lastAt) > WINDOW_MS) return { ok: false, error: "window", lastAt: lastAt || undefined };

  const res = await deps.fetch(`${GRAPH}/${deps.phoneId}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${deps.token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", recipient_type: "individual", to, type: "text", text: { body: input.text, preview_url: true } }),
    signal: AbortSignal.timeout(10_000)
  });
  const data = (await res.json().catch(() => null)) as { messages?: { id?: string }[]; error?: { code?: number; message?: string; error_data?: { details?: string } } } | null;
  const messageId = data?.messages?.[0]?.id ?? "";
  if (!res.ok || !messageId) {
    const e = data?.error;
    const detail = [e?.code, e?.error_data?.details ?? e?.message].filter(Boolean).join(" ").slice(0, 300);
    return { ok: false, error: "meta", detail: detail || `HTTP ${res.status}` };
  }

  // Written as the admin (created_by = them), so it never counts as the customer's message.
  const at = new Date(now).toISOString();
  const saved = await deps
    .rest("crm_activities", {
      method: "POST",
      body: { lead_id: input.leadId, kind: "whatsapp", body: `${TEAM_PREFIX}${input.text}`.slice(0, 2000), happened_at: at, from_team: true },
      prefer: "return=minimal"
    })
    .catch(() => ({ status: 0, data: null }));
  return { ok: true, at, messageId, logged: saved.status >= 200 && saved.status < 300 };
}
