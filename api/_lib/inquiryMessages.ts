// Texts for the inquiries inbox (api/inquiry.ts): the team's Telegram alert and email
// (Arabic), and the "we received your message" email to the visitor in their language.
import { escapeHtml } from "./telegram.js";
import { partnerLine } from "./marketerSignals.js";
import { SITE_LANGUAGE_AR, TEAM_INBOX, TEAM_PHONE, fill, layout, ltrSpan, rowsHtml, type SiteLocale } from "./bookingMessages.js";

export type InquiryKind = "contact" | "property_request" | "consultation";

export interface InquiryDetails {
  reference: string;
  kind: InquiryKind;
  /** Set for a question from the Buyer's Guide page: the stage the visitor picked. */
  guideStage?: string;
  /** Set for the form at the end of a project page: the project's name (visitor's language
   *  and Arabic) and the page the visitor filled it in on. */
  project?: { name: string; nameAr: string; page: string };
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  projects: { nameAr: string; url: string }[];
  /** "Turkish citizenship" etc., in Arabic, for the team. */
  interestsAr: string[];
  /** The form's other answers as [label, value] in Arabic (property type, budget, service…). */
  summaryAr: [string, string][];
  locale: SiteLocale;
  source: string | null;
  origin: string;
}

const KIND_AR: Record<InquiryKind, string> = {
  contact: "رسالة من صفحة تواصل معنا",
  property_request: "طلب عقار مخصص",
  consultation: "طلب استشارة التصميم الهندسي"
};

const GUIDE_AR = "سؤال من دليل المشتري";
const GUIDE_STAGE_AR: Record<string, string> = {
  before: "قبل الشراء",
  purchase: "عند الشراء",
  after: "بعد استلام المفتاح",
  other: "موضوع آخر"
};

/** The request's name for the team: a project page, a Buyer's Guide question, or the form it came from. */
const kindAr = (d: InquiryDetails) => (d.project ? `طلب من صفحة مشروع ${d.project.nameAr}` : d.guideStage ? GUIDE_AR : KIND_AR[d.kind]);

const PROJECT_PAGE_AR = "صفحة المشروع التي أُرسل منها";

/** Telegram allows 4096 characters; the full message is always in the inbox. */
const TELEGRAM_MESSAGE_MAX = 1200;

export const inboxUrl = (origin: string) => `${origin}/ar/admin/inquiries`;

function teamRows(d: InquiryDetails): [string, string][] {
  return [
    ["رقم الطلب", d.reference],
    ["الاسم", d.name],
    ["الهاتف", d.phone],
    ["الإيميل", d.email],
    ...(d.guideStage ? ([["المرحلة", GUIDE_STAGE_AR[d.guideStage] ?? d.guideStage]] as [string, string][]) : []),
    ...(d.projects.length ? ([["المشاريع", d.projects.map((p) => p.nameAr).join("، ")]] as [string, string][]) : []),
    ...(d.project ? ([[PROJECT_PAGE_AR, d.project.page]] as [string, string][]) : []),
    ...(d.interestsAr.length ? ([["الاهتمامات", d.interestsAr.join("، ")]] as [string, string][]) : []),
    ...d.summaryAr,
    ...(d.subject ? ([["الموضوع", d.subject]] as [string, string][]) : []),
    ["لغة الموقع", SITE_LANGUAGE_AR[d.locale]],
    ...(d.source ? ([["المصدر", d.source]] as [string, string][]) : [])
  ];
}

export function teamTelegram(d: InquiryDetails): string {
  const lines = [`<b>📩 حضارة للعقار — ${kindAr(d)}</b>`];
  for (const [label, value] of teamRows(d)) {
    if (label === "المشاريع") {
      lines.push(`${label}: ${d.projects.map((p) => `<a href="${escapeHtml(p.url)}">${escapeHtml(p.nameAr)}</a>`).join("، ")}`);
    } else if (label === PROJECT_PAGE_AR) {
      lines.push(`${label}: <a href="${escapeHtml(value)}">${escapeHtml(value)}</a>`);
    } else {
      lines.push(`${label}: ${escapeHtml(value)}`);
    }
  }
  if (d.message) {
    const message = d.message.length > TELEGRAM_MESSAGE_MAX ? `${d.message.slice(0, TELEGRAM_MESSAGE_MAX)}…` : d.message;
    lines.push("", `💬 ${escapeHtml(message)}`);
  }
  const partner = partnerLine(d.name, d.subject, d.message, ...d.summaryAr.map(([, v]) => v));
  if (partner) lines.push("", partner);
  lines.push("", `<a href="${escapeHtml(inboxUrl(d.origin))}">فتح صندوق الاستفسارات</a>`);
  return lines.join("\n");
}

export function teamEmail(d: InquiryDetails): { subject: string; html: string; text: string } {
  const rows = teamRows(d).map(([label, value]): [string, string] => {
    if (label === "الهاتف") return [label, `<a href="tel:${escapeHtml(d.phone.replace(/[^\d+]/g, ""))}" dir="ltr" style="color:#0f2b21">${escapeHtml(value)}</a>`];
    if (label === "الإيميل") return [label, `<a href="mailto:${escapeHtml(value)}" dir="ltr" style="color:#0f2b21">${escapeHtml(value)}</a>`];
    if (label === "رقم الطلب") return [label, ltrSpan(escapeHtml(value))];
    if (label === "المشاريع") return [label, d.projects.map((p) => `<a href="${escapeHtml(p.url)}" style="color:#0f2b21">${escapeHtml(p.nameAr)}</a>`).join("، ")];
    if (label === PROJECT_PAGE_AR) return [label, `<a href="${escapeHtml(value)}" dir="ltr" style="color:#0f2b21;word-break:break-all">${escapeHtml(value)}</a>`];
    return [label, escapeHtml(value)];
  });
  const message = d.message
    ? `<p style="margin:16px 0 6px;color:#6f776f;font-size:13px">الرسالة</p>
      <p style="margin:0;padding:12px 14px;border:1px solid #eee7d8;border-radius:10px;background:#fbf9f4;white-space:pre-wrap">${escapeHtml(d.message)}</p>`
    : "";

  const html = layout(
    `
      <p style="margin:0 0 14px;font-size:17px;color:#0f2b21;font-weight:700">📩 ${kindAr(d)}</p>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border:1px solid #eee7d8;border-radius:10px;border-collapse:separate;overflow:hidden">${rowsHtml(rows, true)}</table>
      ${message}
      <p style="margin:16px 0 6px">الرد على هذا الإيميل بيوصل مباشرة للزبون.</p>
      <p style="margin:12px 0 0"><a href="${escapeHtml(inboxUrl(d.origin))}" style="display:inline-block;background:#c9a24b;color:#081a14;font-weight:700;padding:10px 18px;border-radius:6px;text-decoration:none">فتح صندوق الاستفسارات</a></p>`,
    true,
    "ar"
  );

  const text = [kindAr(d), "", ...teamRows(d).map(([l, v]) => `${l}: ${v}`), "", d.message, "", `صندوق الاستفسارات: ${inboxUrl(d.origin)}`]
    .filter((line, i, all) => line || all[i - 1])
    .join("\n");
  const subject = d.project ? `طلب جديد لمشروع ${d.project.nameAr}: ${d.name} (${d.reference})` : `${kindAr(d)}: ${d.name} (${d.reference})`;
  return { subject, html, text };
}

interface VisitorText {
  subject: string;
  hello: string;
  intro: string;
  reference: string;
  next: string;
  yourMessage: string;
  contact: string;
  site: string;
}

const VISITOR: Record<SiteLocale, VisitorText> = {
  en: {
    subject: "We received your message — HADARA Real Estate ({ref})",
    hello: "Hello {name},",
    intro: "Thank you for contacting HADARA Real Estate. Your message has reached our team.",
    reference: "Your request number: {ref}",
    next: "One of our advisors will contact you shortly.",
    yourMessage: "Your message",
    contact: "For anything urgent, call or message us on WhatsApp:",
    site: "Visit our website"
  },
  ar: {
    subject: "وصلتنا رسالتك — حضارة العقارية ({ref})",
    hello: "مرحباً {name}،",
    intro: "شكراً لتواصلك مع حضارة العقارية. وصلت رسالتك إلى فريقنا.",
    reference: "رقم طلبك: {ref}",
    next: "سيتواصل معك أحد مستشارينا قريباً.",
    yourMessage: "رسالتك",
    contact: "للأمور العاجلة، اتصل بنا أو راسلنا عبر واتساب:",
    site: "زيارة موقعنا"
  },
  fa: {
    subject: "پیام شما به دست ما رسید — املاک حضارا ({ref})",
    hello: "{name} عزیز، سلام",
    intro: "از اینکه با املاک حضارا (HADARA Real Estate) تماس گرفتید سپاسگزاریم. پیام شما به تیم ما رسید.",
    reference: "شماره درخواست شما: {ref}",
    next: "یکی از مشاوران ما به‌زودی با شما تماس خواهد گرفت.",
    yourMessage: "پیام شما",
    contact: "برای موارد فوری، با ما تماس بگیرید یا در WhatsApp پیام دهید:",
    site: "مشاهده وب‌سایت ما"
  },
  fr: {
    subject: "Nous avons bien reçu votre message — HADARA Real Estate ({ref})",
    hello: "Bonjour {name},",
    intro: "Merci d'avoir contacté HADARA Real Estate. Votre message est bien parvenu à notre équipe.",
    reference: "Votre numéro de demande : {ref}",
    next: "L'un de nos conseillers vous contactera très prochainement.",
    yourMessage: "Votre message",
    contact: "Pour toute urgence, appelez-nous ou écrivez-nous sur WhatsApp :",
    site: "Visiter notre site"
  },
  ru: {
    subject: "Мы получили ваше сообщение — HADARA Real Estate ({ref})",
    hello: "Здравствуйте, {name}!",
    intro: "Спасибо, что обратились в HADARA Real Estate. Ваше сообщение получено нашей командой.",
    reference: "Номер вашего запроса: {ref}",
    next: "Наш консультант свяжется с вами в ближайшее время.",
    yourMessage: "Ваше сообщение",
    contact: "По срочным вопросам звоните или пишите нам в WhatsApp:",
    site: "Перейти на сайт"
  },
  de: {
    subject: "Wir haben Ihre Nachricht erhalten — HADARA Real Estate ({ref})",
    hello: "Guten Tag {name},",
    intro: "Vielen Dank, dass Sie HADARA Real Estate kontaktiert haben. Ihre Nachricht ist bei unserem Team angekommen.",
    reference: "Ihre Anfragenummer: {ref}",
    next: "Einer unserer Berater meldet sich in Kürze bei Ihnen.",
    yourMessage: "Ihre Nachricht",
    contact: "Für dringende Anliegen rufen Sie uns an oder schreiben Sie uns auf WhatsApp:",
    site: "Zu unserer Website"
  }
};

/** A Buyer's Guide question: "we received your request; the relevant team will get back to you". */
const VISITOR_GUIDE: Record<SiteLocale, Pick<VisitorText, "subject" | "intro" | "next" | "yourMessage">> = {
  en: {
    subject: "We received your request — HADARA Real Estate ({ref})",
    intro: "Thank you, we have received your request.",
    next: "It will be reviewed by the relevant team, and we will get back to you with a call or the information you need as soon as possible.",
    yourMessage: "Your question"
  },
  ar: {
    subject: "تم استلام طلبك — حضارة العقارية ({ref})",
    intro: "شكراً لك، تم استلام طلبك.",
    next: "سيُعرض طلبك على الفريق المختص، وسنعود إليك باتصال أو بالمعلومة المطلوبة في أقرب وقت.",
    yourMessage: "سؤالك"
  },
  fa: {
    subject: "درخواست شما دریافت شد — املاک حضارا ({ref})",
    intro: "سپاسگزاریم، درخواست شما دریافت شد.",
    next: "درخواست شما به تیم مربوط ارجاع داده می‌شود و در اسرع وقت با تماس یا اطلاعات مورد نیاز به شما پاسخ می‌دهیم.",
    yourMessage: "پرسش شما"
  },
  fr: {
    subject: "Nous avons bien reçu votre demande — HADARA Real Estate ({ref})",
    intro: "Merci, nous avons bien reçu votre demande.",
    next: "Elle sera examinée par l'équipe compétente, et nous reviendrons vers vous par téléphone ou avec l'information demandée dans les meilleurs délais.",
    yourMessage: "Votre question"
  },
  ru: {
    subject: "Мы получили ваш запрос — HADARA Real Estate ({ref})",
    intro: "Спасибо, ваш запрос получен.",
    next: "Его рассмотрит профильная команда, и мы свяжемся с вами по телефону или пришлём нужную информацию в ближайшее время.",
    yourMessage: "Ваш вопрос"
  },
  de: {
    subject: "Wir haben Ihre Anfrage erhalten — HADARA Real Estate ({ref})",
    intro: "Vielen Dank, wir haben Ihre Anfrage erhalten.",
    next: "Das zuständige Team prüft sie, und wir melden uns so bald wie möglich mit einem Anruf oder den gewünschten Informationen bei Ihnen.",
    yourMessage: "Ihre Frage"
  }
};

/** The form at the end of a project page: "we received your request about {project}; we will contact you". */
const VISITOR_PROJECT: Record<SiteLocale, Pick<VisitorText, "subject" | "intro" | "next">> = {
  en: {
    subject: "We received your request about {project} — HADARA Real Estate ({ref})",
    intro: "Thank you for your interest in {project}. We have received your request.",
    next: "One of our advisors will contact you shortly."
  },
  ar: {
    subject: "تم استلام طلبك بخصوص {project} — حضارة العقارية ({ref})",
    intro: "شكراً لاهتمامك بمشروع {project}. تم استلام طلبك.",
    next: "سيتواصل معك أحد مستشارينا قريباً."
  },
  fa: {
    subject: "درخواست شما درباره {project} دریافت شد — املاک حضارا ({ref})",
    intro: "از علاقه شما به پروژه {project} سپاسگزاریم. درخواست شما دریافت شد.",
    next: "یکی از مشاوران ما به‌زودی با شما تماس خواهد گرفت."
  },
  fr: {
    subject: "Nous avons bien reçu votre demande concernant {project} — HADARA Real Estate ({ref})",
    intro: "Merci de l'intérêt que vous portez à {project}. Nous avons bien reçu votre demande.",
    next: "L'un de nos conseillers vous contactera très prochainement."
  },
  ru: {
    subject: "Мы получили вашу заявку по проекту {project} — HADARA Real Estate ({ref})",
    intro: "Спасибо за интерес к проекту {project}. Ваша заявка получена.",
    next: "Наш консультант свяжется с вами в ближайшее время."
  },
  de: {
    subject: "Wir haben Ihre Anfrage zu {project} erhalten — HADARA Real Estate ({ref})",
    intro: "Vielen Dank für Ihr Interesse an {project}. Wir haben Ihre Anfrage erhalten.",
    next: "Einer unserer Berater meldet sich in Kürze bei Ihnen."
  }
};

export function visitorEmail(d: InquiryDetails): { subject: string; html: string; text: string } {
  const base = d.guideStage ? { ...VISITOR[d.locale], ...VISITOR_GUIDE[d.locale] } : VISITOR[d.locale];
  const t = d.project
    ? (() => {
        const p = VISITOR_PROJECT[d.locale];
        const project = d.project.name;
        return { ...base, subject: p.subject.replace("{project}", project), intro: p.intro.replace("{project}", project), next: p.next };
      })()
    : base;
  const rtl = d.locale === "ar" || d.locale === "fa";
  const site = d.locale === "en" ? d.origin : `${d.origin}/${d.locale}`;
  const message = d.message
    ? `<p style="margin:18px 0 6px;color:#6f776f;font-size:13px">${escapeHtml(t.yourMessage)}</p>
      <p style="margin:0;padding:12px 14px;border:1px solid #eee7d8;border-radius:10px;background:#fbf9f4;white-space:pre-wrap">${escapeHtml(d.message)}</p>`
    : "";
  const html = layout(
    `
      <p style="margin:0 0 12px">${escapeHtml(fill(t.hello, { name: d.name }))}</p>
      <p style="margin:0 0 12px">${escapeHtml(t.intro)}</p>
      <p style="margin:0 0 12px;padding:12px 14px;border-radius:10px;background:#f3ecd9;color:#0f2b21;font-weight:700">${fill(escapeHtml(t.reference), { ref: ltrSpan(escapeHtml(d.reference)) })}</p>
      <p style="margin:0">${escapeHtml(t.next)}</p>
      ${message}
      <p style="margin:18px 0 0">${escapeHtml(t.contact)} ${ltrSpan(TEAM_PHONE)}</p>
      <p style="margin:14px 0 0"><a href="${escapeHtml(site)}" style="color:#0f2b21">${escapeHtml(t.site)}</a></p>`,
    rtl,
    d.locale
  );
  const text = [
    fill(t.hello, { name: d.name }),
    "",
    t.intro,
    fill(t.reference, { ref: d.reference }),
    t.next,
    ...(d.message ? ["", `${t.yourMessage}:`, d.message] : []),
    "",
    `${t.contact} ${TEAM_PHONE}`,
    `${TEAM_INBOX} · ${site}`
  ].join("\n");
  return { subject: fill(t.subject, { ref: d.reference }), html, text };
}
