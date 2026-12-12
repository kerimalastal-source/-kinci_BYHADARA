/**
 * Does a message read like it comes from a marketing company or a marketer / broker rather
 * than a buyer? Owner's request 2026-12-12: marketing firms and marketers write to us too
 * (for example "Ali from *super proje pazarlama*" offering Bizimevler 11 & 12), and the
 * system must tell them apart from customers.
 *
 * This is only a hint: the team confirms it (the "contact type" on the customer's record,
 * public.crm_leads.party, migration 0047). Shared by the server's Telegram alerts and the
 * admin pages, so it has no Node or DOM dependency.
 */

export type MarketerSignal = "agency" | "marketer";

const TURKISH: Record<string, string> = { "ı": "i", "ş": "s", "ç": "c", "ğ": "g", "ö": "o", "ü": "u" };

/** Lower-case, Turkish letters folded to plain Latin, Arabic diacritics and tatweel removed. */
function normalize(text: string): string {
  return text
    .toLocaleLowerCase("tr")
    .normalize("NFD")
    .replace(/̇/g, "")
    .normalize("NFC")
    .replace(/[ışçğöü]/g, (c) => TURKISH[c] ?? c)
    .replace(/[ً-ْـ]/g, "");
}

/** A company that sells or advertises property for others. */
const AGENCY = [
  /pazarlama/,
  /emlak\s*(ofis|danismanlik|sirket)/,
  /gayrimenkul\s*(ofis|danismanlik|sirket|ltd|a\.?s\b)/,
  /\breal\s*estate\s*(agency|agencies|company|office|brokerage)\b/,
  /\b(agency|brokerage|property\s*portal)\b/,
  /شركة\s*(تسويق|عقار|للتسويق|للعقار)/,
  /مكتب\s*(عقار|للعقار|تسويق)/
];

/** A person who markets or brokers property (or offers to). */
const MARKETER = [
  /\b(broker|realtor|real\s*estate\s*agent|property\s*agent|sales\s*agent)\b/,
  /\bemlakci\b/,
  /\bdanisman\b/,
  /مسوق/,
  /وسيط/,
  /سمسار/,
  /(اسوق|نسوق|بتسويق|تسويق)\s*(مشاريع|المشاريع|عقار|العقار|شقق)/
];

/** The Telegram line for the team when a first message reads like a marketer's, or "". */
export function partnerLine(...texts: (string | null | undefined)[]): string {
  const signal = marketerSignal(...texts);
  if (!signal) return "";
  return signal === "agency"
    ? "🏷️ تبدو الرسالة من شركة تسويق عقاري، لا من مشترٍ. علّمها «شركة تسويق» من صندوق الاستفسارات."
    : "🏷️ تبدو الرسالة من مسوّق أو وسيط عقاري، لا من مشترٍ. علّمها «مسوّق أو وسيط» من صندوق الاستفسارات.";
}

export function marketerSignal(...texts: (string | null | undefined)[]): MarketerSignal | null {
  const text = normalize(texts.filter(Boolean).join(" \n "));
  if (!text.trim()) return null;
  if (AGENCY.some((re) => re.test(text))) return "agency";
  if (MARKETER.some((re) => re.test(text))) return "marketer";
  return null;
}
