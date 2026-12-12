import { supabase } from "../lib/supabase";
import type { CrmActivity } from "./crmActivities";

/**
 * Replying on WhatsApp from a customer's record (/admin/customers): the message goes out from
 * the company number through /api/meta-leads (action "whatsapp-send", api/_lib/whatsappSend.ts),
 * only within 24 hours of the customer's last WhatsApp message.
 */

export const WINDOW_MS = 24 * 60 * 60 * 1000;
export const MAX_TEXT = 1000;
/** How the webhook writes a customer's own WhatsApp message in the log. */
const CUSTOMER_PREFIX = "رسالة من الزبون: ";

/** The customer's latest own WhatsApp message in their log (newest first), if any. */
export function lastCustomerMessage(activities: CrmActivity[]): CrmActivity | undefined {
  return activities.find((a) => a.kind === "whatsapp" && a.body.startsWith(CUSTOMER_PREFIX));
}

/** When the 24-hour window closes (ms), or 0 when it already has. */
export function windowEnd(activities: CrmActivity[], now = Date.now()): number {
  const last = lastCustomerMessage(activities);
  if (!last) return 0;
  const end = Date.parse(last.happened_at) + WINDOW_MS;
  return end > now ? end : 0;
}

export type SendOutcome =
  | { ok: true; logged: boolean }
  | { ok: false; error: "window" | "token" | "meta" | "failed" | "session" | "forbidden"; detail?: string };

export async function sendWhatsAppReply(leadId: string, text: string, phone: string): Promise<SendOutcome> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) return { ok: false, error: "session" };
  try {
    const res = await fetch("/api/meta-leads", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ action: "whatsapp-send", leadId, text, phone })
    });
    if (res.status === 403) return { ok: false, error: "forbidden" };
    const body = (await res.json().catch(() => null)) as { ok?: boolean; logged?: boolean; error?: string; missing?: string; detail?: string } | null;
    if (body?.ok) return { ok: true, logged: body.logged !== false };
    if (body?.missing) return { ok: false, error: "token" };
    if (body?.error === "window") return { ok: false, error: "window" };
    if (body?.error === "meta") return { ok: false, error: "meta", detail: body.detail };
    return { ok: false, error: "failed" };
  } catch {
    return { ok: false, error: "failed" };
  }
}
