// "Property Laws" page (/property-laws): the current rules in short + legal updates.
//
// Owner's rules (2026-09-29): every item comes ONLY from a Turkish government or official
// source (Resmî Gazete, mevzuat.gov.tr, ministries, TKGM, GİB, Göç İdaresi, NVİ, TBMM…),
// never from news sites, social media, agencies or blogs, and every item shows the link
// to that official source. The owner reviews and approves each item before it goes live.
//
// The texts live in the dictionaries: `lawsData.rules.<id>` ({title, text}) and
// `lawsData.updates.<id>` ({title, summary, before?, after, affects, help}).

/** The page (menu link, sitemap, prerendered pages) stays off until the owner approves it. */
export const LAWS_PAGE_LIVE = true;

export const LAW_TOPICS = ["citizenship", "residence", "ownership", "taxes", "rent"] as const;
export type LawTopic = (typeof LAW_TOPICS)[number];

/** Official publishers; their names are translated under `laws.sources.<key>`. */
export type LawSourceKey = "resmiGazete" | "mevzuat" | "tkgm" | "gib" | "goc" | "ticaret" | "tbmm" | "nvi" | "tuik";

export interface LawSource {
  key: LawSourceKey;
  url: string;
  /** Issue date (YYYY-MM-DD), shown next to the publisher when one item cites two issues of the same source. */
  date?: string;
}

interface LawItem {
  id: string;
  topic: LawTopic;
  sources: LawSource[];
  /** When a person last checked the item against its official source (YYYY-MM-DD). */
  checked: string;
  /** Only approved items are shown on the live page (drafts appear with ?preview). */
  approved: boolean;
}

/** "The current rules in short". */
export type LawRule = LawItem;

/** A dated legal update (newest first on the page). */
export interface LawUpdate extends LawItem {
  /** Date of the decision / publication (YYYY-MM-DD). */
  decided: string;
  /** Date it applies from, when different (YYYY-MM-DD). */
  effective?: string;
  /** Official reference in Turkish, e.g. "7566 sayılı Kanun · Resmî Gazete 33112". */
  reference: string;
  /** A bill still in parliament: shown with a "not law yet" badge. */
  stage?: "proposal";
  /** A blog article (slug) that explains the topic, linked from the item's own page. */
  article?: string;
}

/** Each approved update has its own page, /property-laws/<id>, so search engines can list it (owner 2026-11-25). */
export const lawPath = (id: string) => `/property-laws/${id}`;

/** Only government / official hosts are ever linked (owner's rule). */
export function isOfficialUrl(url: string): boolean {
  try {
    const { protocol, hostname } = new URL(url);
    return protocol === "https:" && (hostname.endsWith(".gov.tr") || hostname === "gov.tr");
  } catch {
    return false;
  }
}

export const lawRules: LawRule[] = [
  {
    id: "citizenship-property",
    topic: "citizenship",
    sources: [
      { key: "mevzuat", url: "https://www.mevzuat.gov.tr/MevzuatMetin/21.5.2010139.pdf" },
      { key: "tkgm", url: "https://www.tkgm.gov.tr/yabancii-db/vatandaslik-icin-tasinmaz-edinimi-hakkinda-mevzuat" }
    ],
    checked: "2026-10-14",
    approved: true
  },
  {
    id: "residence-property",
    topic: "residence",
    sources: [{ key: "goc", url: "https://e-ikamet.goc.gov.tr/Ikamet/BasvuruIstenenBelgeler/BasvuruFormuIstenenBelgeler?tur=0" }],
    checked: "2026-10-01",
    approved: true
  },
  {
    id: "residence-closed-areas",
    topic: "residence",
    sources: [
      { key: "goc", url: "https://www.goc.gov.tr/mahalle-kapatma-duyurusu-hk" }
    ],
    checked: "2026-10-01",
    approved: true
  },
  {
    id: "valuation-report",
    topic: "ownership",
    sources: [{ key: "tkgm", url: "https://tkgm.gov.tr/tr/icerik/yabanciya-konut-satisinda-degerleme-zorunlulugu" }],
    checked: "2026-10-01",
    approved: true
  },
  {
    id: "currency-certificate",
    topic: "ownership",
    sources: [
      { key: "tkgm", url: "https://www.tkgm.gov.tr/yabancilarin-gayrimenkul-aliminda-doviz-bozdurma-zorunlulugu-ile-ilgili-sikca-sorulan-sorular" }
    ],
    checked: "2026-10-01",
    approved: true
  },
  {
    id: "title-deed-fee",
    topic: "taxes",
    sources: [{ key: "mevzuat", url: "https://www.mevzuat.gov.tr/MevzuatMetin/1.5.492.pdf" }],
    checked: "2026-10-14",
    approved: true
  },
  {
    id: "property-tax",
    topic: "taxes",
    sources: [
      { key: "gib", url: "https://www.gib.gov.tr/vergi-konulari/1_bireysel/6_emlak_vergisi/6" },
      { key: "mevzuat", url: "https://www.mevzuat.gov.tr/MevzuatMetin/1.5.1319.pdf" }
    ],
    checked: "2026-10-14",
    approved: true
  },
  {
    id: "rent-increase",
    topic: "rent",
    sources: [{ key: "mevzuat", url: "https://www.mevzuat.gov.tr/MevzuatMetin/1.5.6098.pdf" }],
    checked: "2026-10-14",
    approved: true
  }
];

export const lawUpdates: LawUpdate[] = [
  {
    id: "rent-increase-cap-december-2026",
    article: "rent-increase-limit-turkey",
    topic: "rent",
    decided: "2026-12-03",
    effective: "2026-12-01",
    reference: "6098 sayılı Türk Borçlar Kanunu md. 344 · TÜİK Tüketici Fiyat Endeksi, Kasım 2026 (on iki aylık ortalamalara göre değişim %31,13)",
    sources: [
      { key: "tuik", url: "https://veriportali.tuik.gov.tr/tr/press/58299" },
      { key: "mevzuat", url: "https://www.mevzuat.gov.tr/MevzuatMetin/1.5.6098.pdf" }
    ],
    checked: "2026-12-03",
    approved: true
  },
  {
    id: "rent-payment-by-bank",
    article: "rent-increase-limit-turkey",
    topic: "rent",
    decided: "2024-10-17",
    effective: "2024-10-17",
    reference: "Gelir Vergisi Genel Tebliği (Seri No: 328) · Resmî Gazete 32695 (17/10/2024)",
    sources: [
      { key: "resmiGazete", url: "https://www.resmigazete.gov.tr/eskiler/2024/10/20241017-5.htm" }
    ],
    checked: "2026-12-03",
    approved: true
  },
  {
    id: "revaluation-rate-2026-property-tax",
    article: "emlak-vergisi-property-tax",
    topic: "taxes",
    decided: "2026-11-24",
    reference: "Vergi Usul Kanunu Genel Tebliği (Sıra No: 599) · Resmî Gazete 33440 (24/11/2026); 1319 sayılı Emlak Vergisi Kanunu md. 29 ve değerli konut vergisi hükümleri",
    sources: [
      { key: "resmiGazete", url: "https://www.resmigazete.gov.tr/eskiler/2026/11/20261124-3.htm" },
      { key: "mevzuat", url: "https://www.mevzuat.gov.tr/MevzuatMetin/1.5.1319.pdf" }
    ],
    checked: "2026-11-26",
    approved: true
  },
  {
    id: "investor-residence-3-5-years",
    article: "investor-residence-permit-turkey",
    topic: "residence",
    decided: "2026-11-18",
    effective: "2026-11-18",
    reference: "Yabancı Yatırımcılara Düzenlenecek İkamet İzinlerine Dair Karar (Karar Sayısı: 11994) · Resmî Gazete 33434 (18/11/2026)",
    sources: [
      { key: "resmiGazete", url: "https://www.resmigazete.gov.tr/eskiler/2026/11/20261118-3.pdf" }
    ],
    checked: "2026-11-20",
    approved: true
  },
  {
    id: "tourism-rental-permit-30-days",
    topic: "rent",
    decided: "2026-10-27",
    effective: "2026-10-27",
    reference: "Konutların Turizm Amaçlı Kiralanması Faaliyetlerinin Düzenlenmesine İlişkin Yönetmelikte Değişiklik · Resmî Gazete 33413 (27/10/2026)",
    sources: [
      { key: "resmiGazete", url: "https://www.resmigazete.gov.tr/eskiler/2026/10/20261027-2.htm" }
    ],
    checked: "2026-11-20",
    approved: true
  },
  {
    id: "law-7579-site-fees",
    article: "monthly-fees-aidat",
    topic: "ownership",
    decided: "2026-05-22",
    effective: "2026-05-22",
    reference: "7579 sayılı Kanun · Resmî Gazete 33261",
    sources: [
      { key: "resmiGazete", url: "https://www.resmigazete.gov.tr/eskiler/2026/05/20260522-1.htm" },
      { key: "mevzuat", url: "https://www.mevzuat.gov.tr/MevzuatMetin/1.5.634.pdf" },
      { key: "tbmm", url: "https://www.tbmm.gov.tr/Haber/Detay?Id=aa080044-527c-4f57-9c9e-019bc3003b80" }
    ],
    checked: "2026-10-14",
    approved: true
  },
  {
    id: "rent-regulation-board-bill",
    topic: "rent",
    decided: "2026-07-01",
    reference: "Toplu Konut Kanunu ile Türk Borçlar Kanununda Değişiklik Yapılmasına İlişkin Kanun Teklifi",
    stage: "proposal",
    sources: [{ key: "tbmm", url: "https://www.tbmm.gov.tr/Yasama/KanunTeklifi/9bf8033d-8af3-4dc7-ac99-019f1debe16f" }],
    checked: "2026-10-01",
    approved: true
  },
  {
    id: "secure-payment-system",
    article: "secure-payment-system-turkey",
    topic: "ownership",
    decided: "2026-10-01",
    effective: "2026-12-01",
    reference: "Taşınmaz Ticareti Hakkında Yönetmelikte Değişiklik · Resmî Gazete 33238 (29/4/2026) ve 33387 (1/10/2026)",
    sources: [
      { key: "resmiGazete", url: "https://www.resmigazete.gov.tr/eskiler/2026/10/20261001-1-1.htm", date: "2026-10-01" },
      { key: "resmiGazete", url: "https://www.resmigazete.gov.tr/eskiler/2026/04/20260429-4.htm", date: "2026-04-29" },
      {
        key: "ticaret",
        url: "https://ticaret.gov.tr/haberler/tasinmaz-satislarinda-guvenli-odeme-sistemi-ile-ilgili-yonetmelik-degisikligi-hakkinda-basin-aciklamasi"
      },
      {
        key: "ticaret",
        url: "https://ticaret.gov.tr/duyurular/tasinmaz-satislarinda-guvenli-odeme-sistemi-rehberi",
        date: "2026-11-30"
      }
    ],
    checked: "2026-11-30",
    approved: true
  },
  {
    id: "savings-finance-foreigners",
    topic: "ownership",
    decided: "2026-01-22",
    reference: "TKGM Yabancı İşler Dairesi duyurusu",
    sources: [{ key: "tkgm", url: "https://www.tkgm.gov.tr/en/yabanci-isler-duyuru?page=1" }],
    checked: "2026-10-01",
    approved: true
  },
  {
    id: "valuable-housing-tax-2026",
    topic: "taxes",
    decided: "2025-12-31",
    effective: "2026-01-01",
    reference: "GİB · 2026 Değerli Konut Vergisi Rehberi",
    sources: [
      {
        key: "gib",
        url: "https://cdn.gib.gov.tr/api/gibportal-file/file/getFileResources?objectKey=arsiv%2Ffileadmin%2Fbeyannamerehberi%2F2026%2F2026_Degerli_Konut_Vergisi_Rehberi.pdf"
      }
    ],
    checked: "2026-10-01",
    approved: true
  },
  {
    id: "property-tax-cap-2026",
    article: "emlak-vergisi-property-tax",
    topic: "taxes",
    decided: "2025-12-19",
    effective: "2026-01-01",
    reference: "7566 sayılı Kanun · Resmî Gazete 33112",
    sources: [
      { key: "resmiGazete", url: "https://www.resmigazete.gov.tr/eskiler/2025/12/20251219-1.htm" },
      { key: "mevzuat", url: "https://www.mevzuat.gov.tr/MevzuatMetin/1.5.1319.pdf" }
    ],
    checked: "2026-10-14",
    approved: true
  },
  {
    id: "title-deed-declared-price",
    article: "taxes-and-tapu-fees",
    topic: "taxes",
    decided: "2025-12-19",
    reference: "7566 sayılı Kanun · Resmî Gazete 33112",
    sources: [
      { key: "resmiGazete", url: "https://www.resmigazete.gov.tr/eskiler/2025/12/20251219-1.htm" },
      { key: "mevzuat", url: "https://www.mevzuat.gov.tr/MevzuatMetin/1.5.492.pdf" }
    ],
    checked: "2026-10-14",
    approved: true
  },
  {
    id: "citizenship-amount-certificate",
    article: "citizenship-by-real-estate",
    topic: "citizenship",
    decided: "2024-12-09",
    reference: "TKGM 2024/4 sayılı Genelge (değişik)",
    sources: [
      { key: "tkgm", url: "https://www.tkgm.gov.tr/yabancii-db/turk-vatandasligi-kanunu-uygulama-yonetmeligi-hk-20244-sayili-genelge" }
    ],
    checked: "2026-10-01",
    approved: true
  }
];

/** Items visible on the page: approved ones, or every draft in preview mode. */
export function visibleLawItems<T extends LawItem>(items: T[], preview: boolean): T[] {
  return items
    .filter((item) => preview || item.approved)
    .map((item) => ({ ...item, sources: item.sources.filter((s) => isOfficialUrl(s.url)) }))
    .filter((item) => item.sources.length > 0);
}

/** Updates sorted newest first. */
export function sortedLawUpdates(items: LawUpdate[]): LawUpdate[] {
  return [...items].sort((a, b) => b.decided.localeCompare(a.decided));
}
