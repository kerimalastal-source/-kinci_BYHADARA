
export interface BlogPost {
  slug: string;
  priority: number;
  /** First day on the site (YYYY-MM-DD); `updated` is the last time the text was rewritten. Both feed the
   *  BlogPosting dates in the page data and the sitemap's lastmod. */
  published: string;
  updated?: string;
  /** Project slugs shown in the "Projects you may like" box at the end of the article (sold-out ones are
   *  skipped; without it the first available projects by priority are shown). */
  relatedProjects?: string[];
  /** District guides: the Turkish district name as in projects.ts (e.g. "Başakşehir"). The box at the end
   *  of the article then shows all our available projects in that district; when there are fewer than 3,
   *  it adds the `relatedProjects` around it. */
  district?: string;
  /** Official texts the article's rules come from (government .gov.tr pages only), shown under the article
   *  as "Official sources" and listed as `citation` in its page data. The title is the text's own name. */
  sources?: { title: string; url: string }[];
  coverImage: {
    src: string;
    width: number;
    height: number;
  };
}

export const blogPosts: BlogPost[] = [
  {
    slug: "choosing-floor-and-view",
    priority: -53,
    published: "2026-12-25",
    relatedProjects: ["lotus-yali", "sea-pearl-atakoy", "diamond-marin"],
    coverImage: { src: "/images/blog/choosing-floor-and-view.jpg", width: 1536, height: 1024 }
  },
  {
    slug: "buying-trip-checklist",
    priority: -52,
    published: "2026-12-24",
    relatedProjects: ["tual-comfort", "referans-beylikduzu", "sea-pearl-atakoy"],
    sources: [
      { title: "Yabancıya Konut Satışında Değerleme Zorunluluğu", url: "https://www.tkgm.gov.tr/tr/icerik/yabanciya-konut-satisinda-degerleme-zorunlulugu" },
      { title: "Yabancıların Gayrimenkul Alımında Döviz Bozdurma Zorunluluğu ile ilgili Sıkça Sorulan Sorular", url: "https://www.tkgm.gov.tr/yabancilarin-gayrimenkul-aliminda-doviz-bozdurma-zorunlulugu-ile-ilgili-sikca-sorulan-sorular" },
    ],
    coverImage: { src: "/images/blog/buying-trip-checklist.jpg", width: 1500, height: 1000 }
  },
  {
    slug: "inheritance-property-turkey",
    priority: -51,
    published: "2026-12-23",
    relatedProjects: ["tual-comfort", "marmara-haven-villa", "referans-beylikduzu"],
    sources: [
      { title: "Türk Medeni Kanunu (Kanun Numarası: 4721)", url: "https://www.mevzuat.gov.tr/MevzuatMetin/1.5.4721.pdf" },
      { title: "Milletlerarası Özel Hukuk ve Usul Hukuku Hakkında Kanun (Kanun Numarası: 5718)", url: "https://www.mevzuat.gov.tr/MevzuatMetin/1.5.5718.pdf" },
    ],
    coverImage: { src: "/images/blog/inheritance-property-turkey.jpg", width: 1536, height: 1024 }
  },
  {
    slug: "istanbul-districts-for-buyers",
    priority: -50,
    published: "2026-12-22",
    relatedProjects: ["sea-pearl-atakoy", "mesa-yenikent", "dragos"],
    coverImage: { src: "/images/blog/istanbul-districts-for-buyers.jpg", width: 1536, height: 1024 }
  },
  {
    slug: "long-term-residence-permit-turkey",
    priority: -49,
    published: "2026-12-21",
    relatedProjects: ["referans-beylikduzu", "lotus-yali", "sea-pearl-atakoy"],
    sources: [
      { title: "Yabancılar ve Uluslararası Koruma Kanunu (Kanun Numarası: 6458)", url: "https://www.mevzuat.gov.tr/MevzuatMetin/1.5.6458.pdf" },
    ],
    coverImage: { src: "/images/blog/long-term-residence-permit-turkey.jpg", width: 1536, height: 1024 }
  },
  {
    slug: "vat-exemption-foreign-buyers",
    priority: -48,
    published: "2026-12-18",
    relatedProjects: ["buyukyali", "dragos", "casablu-vadi"],
    sources: [
      { title: "Katma Değer Vergisi Kanunu (Kanun Numarası: 3065)", url: "https://www.mevzuat.gov.tr/MevzuatMetin/1.5.3065.pdf" },
    ],
    coverImage: { src: "/images/blog/vat-exemption-foreign-buyers.jpg", width: 1125, height: 750 }
  },
  {
    slug: "utility-subscriptions-after-buying",
    priority: -47,
    published: "2026-12-17",
    relatedProjects: ["tual-comfort", "lotus-yali", "cadde-ispartakule"],
    sources: [
      { title: "İmar Kanunu (Kanun Numarası: 3194)", url: "https://www.mevzuat.gov.tr/MevzuatMetin/1.5.3194.pdf" },
      { title: "Afet Sigortaları Kanunu (Kanun Numarası: 6305)", url: "https://www.mevzuat.gov.tr/MevzuatMetin/1.5.6305.pdf" },
    ],
    coverImage: { src: "/images/blog/utility-subscriptions-after-buying.jpg", width: 1096, height: 731 }
  },
  {
    slug: "residence-closed-neighbourhoods",
    priority: -46,
    published: "2026-12-16",
    relatedProjects: ["referans-beylikduzu", "lotus-yali", "sea-pearl-atakoy"],
    sources: [
      { title: "Göç İdaresi Başkanlığı · “İstanbul’da 39 İlçenin Yabancıların İkamet İzinlerine Kapatıldığı” İddialarına İlişkin Basın Açıklaması", url: "https://www.goc.gov.tr/istanbulda-39-ilcenin-yabancilarin-ikamet-izinlerine-kapatildigi-iddialarina-iliskin-basin-aciklamasi" },
    ],
    coverImage: { src: "/images/blog/residence-closed-neighbourhoods.jpg", width: 1536, height: 1024 }
  },
  {
    slug: "renting-out-your-property",
    priority: -45,
    published: "2026-12-15",
    relatedProjects: ["lotus-sisli", "tual-comfort", "referans-beylikduzu"],
    sources: [
      { title: "Türk Borçlar Kanunu (6098)", url: "https://www.mevzuat.gov.tr/MevzuatMetin/1.5.6098.pdf" },
      { title: "Gelir Vergisi Genel Tebliği (Seri No: 328) · Resmî Gazete 32695 (17/10/2024)", url: "https://www.resmigazete.gov.tr/eskiler/2024/10/20241017-5.htm" },
      { title: "Konutların Turizm Amaçlı Kiralanması Faaliyetlerinin Düzenlenmesine İlişkin Yönetmelikte Değişiklik · Resmî Gazete 33413 (27/10/2026)", url: "https://www.resmigazete.gov.tr/eskiler/2026/10/20261027-2.htm" },
    ],
    coverImage: { src: "/images/blog/renting-out-your-property.jpg", width: 1536, height: 1024 }
  },
  {
    slug: "site-residential-compound-turkey",
    priority: -44,
    published: "2026-12-14",
    relatedProjects: ["referans-beylikduzu", "beylikduzu-living", "lotus-yali"],
    sources: [
      { title: "Kat Mülkiyeti Kanunu (634)", url: "https://www.mevzuat.gov.tr/MevzuatMetin/1.5.634.pdf" },
      { title: "7579 sayılı Kanun · Resmî Gazete 33261 (22/5/2026)", url: "https://www.resmigazete.gov.tr/eskiler/2026/05/20260522-1.htm" },
    ],
    coverImage: { src: "/images/blog/site-residential-compound-turkey.jpg", width: 1500, height: 1000 }
  },
  {
    slug: "european-or-asian-side-istanbul",
    priority: -43,
    published: "2026-12-11",
    relatedProjects: ["referans-pendik", "dragos", "hayat-flora"],
    coverImage: { src: "/images/blog/european-or-asian-side-istanbul.jpg", width: 1536, height: 1024 }
  },
  {
    slug: "beylikduzu-neighbourhoods",
    priority: -42,
    published: "2026-12-09",
    district: "Beylikdüzü",
    coverImage: { src: "/images/blog/beylikduzu-neighbourhoods.jpg", width: 1536, height: 1024 }
  },
  {
    slug: "valuable-housing-tax-turkey",
    priority: -41,
    published: "2026-12-08",
    relatedProjects: ["buyukyali", "sea-pearl-atakoy", "marmara-haven-villa"],
    coverImage: { src: "/images/blog/valuable-housing-tax-turkey.jpg", width: 1422, height: 948 }
  },
  {
    slug: "title-deed-types-turkey",
    priority: -40,
    published: "2026-12-07",
    relatedProjects: ["tual-comfort", "referans-beylikduzu", "marmara-haven-villa"],
    coverImage: { src: "/images/blog/title-deed-types-turkey.jpg", width: 1400, height: 933 }
  },
  {
    slug: "turkish-property-terms-glossary",
    priority: -39,
    published: "2026-12-04",
    relatedProjects: ["referans-beylikduzu", "lotus-yali", "lotus-sisli"],
    coverImage: { src: "/images/blog/turkish-property-terms-glossary.jpg", width: 1536, height: 1024 }
  },
  {
    slug: "rent-increase-limit-turkey",
    priority: -38,
    published: "2026-12-03",
    relatedProjects: ["sea-pearl-atakoy", "tual-comfort", "referans-beylikduzu"],
    coverImage: { src: "/images/blog/rent-increase-limit-turkey.jpg", width: 1096, height: 731 }
  },
  {
    slug: "urban-transformation-kentsel-donusum",
    priority: -37,
    published: "2026-12-03",
    relatedProjects: ["hayat-flora", "sea-pearl-atakoy", "marmara-haven-villa"],
    coverImage: { src: "/images/blog/urban-transformation-kentsel-donusum.jpg", width: 1536, height: 1024 }
  },
  {
    slug: "yasam-vadisi-beylikduzu",
    priority: -36,
    published: "2026-12-02",
    relatedProjects: ["casablu-vadi", "beylikduzu-living", "diamond-marin"],
    coverImage: { src: "/images/blog/yasam-vadisi-beylikduzu.jpg", width: 1536, height: 1024 }
  },
  {
    slug: "earthquake-regulation-2018",
    priority: -35,
    published: "2026-12-01",
    relatedProjects: ["hayat-flora", "buyukyali", "marmara-haven-villa"],
    coverImage: { src: "/images/blog/earthquake-regulation-2018.jpg", width: 1536, height: 1024 }
  },
  {
    slug: "short-term-rental-permit-turkey",
    priority: -34,
    published: "2026-11-30",
    relatedProjects: ["sea-pearl-atakoy", "buyukyali", "tual-comfort"],
    coverImage: { src: "/images/blog/short-term-rental-permit-turkey.jpg", width: 1536, height: 1024 }
  },
  {
    slug: "ispartakule-avcilar-district-guide",
    priority: -33,
    published: "2026-11-27",
    relatedProjects: ["cadde-ispartakule", "hayat-flora"],
    district: "Ispartakule",
    coverImage: { src: "/images/blog/ispartakule-avcilar-district-guide.jpg", width: 1536, height: 1024 }
  },
  {
    slug: "emlak-konut-projects-istanbul",
    priority: -32,
    published: "2026-11-26",
    relatedProjects: ["hayat-flora", "gokturk-kemer-evleri", "vadi-panorama"],
    coverImage: { src: "/images/blog/emlak-konut-projects-istanbul.jpg", width: 1390, height: 927 }
  },
  {
    slug: "secure-payment-system-turkey",
    priority: -31,
    published: "2026-11-25",
    updated: "2026-11-30",
    relatedProjects: ["tual-comfort", "sea-pearl-atakoy", "lotus-yali"],
    coverImage: { src: "/images/blog/secure-payment-system-turkey.jpg", width: 1418, height: 945 }
  },
  {
    slug: "yapi-denetim-building-inspection",
    priority: -30,
    published: "2026-11-24",
    relatedProjects: ["diamond-marin", "lotus-sisli", "marmara-haven-villa"],
    coverImage: { src: "/images/blog/yapi-denetim-building-inspection.jpg", width: 1327, height: 885 }
  },
  {
    slug: "tax-number-foreigners-turkey",
    priority: -29,
    published: "2026-11-23",
    relatedProjects: ["beylikduzu-living", "dragos", "referans-pendik"],
    coverImage: { src: "/images/blog/tax-number-foreigners-turkey.jpg", width: 1536, height: 1024 }
  },
  {
    slug: "investor-residence-permit-turkey",
    priority: -28,
    published: "2026-11-20",
    updated: "2026-12-09",
    relatedProjects: ["beylikduzu-living", "hayat-flora", "dragos"],
    sources: [
      { title: "Cumhurbaşkanı Kararı (Karar Sayısı: 11994), Resmî Gazete 18.11.2026, sayı 33434", url: "https://www.resmigazete.gov.tr/eskiler/2026/11/20261118-3.pdf" }
    ],
    coverImage: { src: "/images/blog/investor-residence-permit-turkey.jpg", width: 1536, height: 1024 }
  },
  {
    slug: "residence-permit-by-property",
    priority: -27,
    published: "2026-11-20",
    relatedProjects: ["alya-konutlari-merkezefendi", "beylikduzu-living", "referans-beylikduzu"],
    coverImage: { src: "/images/blog/residence-permit-by-property.jpg", width: 1536, height: 1024 }
  },
  {
    slug: "emlak-vergisi-property-tax",
    priority: -26,
    published: "2026-11-18",
    relatedProjects: ["tual-comfort", "referans-beylikduzu", "cadde-ispartakule"],
    coverImage: { src: "/images/blog/emlak-vergisi-property-tax.jpg", width: 849, height: 566 }
  },
  {
    slug: "dask-earthquake-insurance",
    priority: -25,
    published: "2026-11-16",
    relatedProjects: ["marmara-haven-villa", "hayat-flora", "diamond-marin"],
    coverImage: { src: "/images/blog/dask-earthquake-insurance.jpg", width: 1448, height: 965 }
  },
  {
    slug: "payment-plans-explained",
    priority: -24,
    published: "2026-11-13",
    relatedProjects: ["beylikduzu-living", "vadi-panorama", "dragos"],
    coverImage: { src: "/images/blog/payment-plans-explained.jpg", width: 1005, height: 670 }
  },
  {
    slug: "maltepe-district-guide",
    priority: -23,
    published: "2026-11-11",
    updated: "2026-12-09",
    relatedProjects: ["dragos", "referans-pendik", "referans-besiktas"],
    district: "Maltepe",
    coverImage: { src: "/images/blog/maltepe-district-guide.jpg", width: 1536, height: 1024 }
  },
  {
    slug: "zeytinburnu-district-guide",
    priority: -22,
    published: "2026-11-11",
    updated: "2026-12-09",
    relatedProjects: ["buyukyali", "alya-city-veliefendi", "alya-konutlari-merkezefendi"],
    district: "Zeytinburnu",
    coverImage: { src: "/images/blog/zeytinburnu-district-guide.jpg", width: 1185, height: 790 }
  },
  {
    slug: "halkali-district-guide",
    priority: -21,
    published: "2026-11-11",
    updated: "2026-12-09",
    relatedProjects: ["hayat-flora", "vadi-panorama", "sea-pearl-atakoy"],
    district: "Küçükçekmece",
    coverImage: { src: "/images/blog/halkali-district-guide.jpg", width: 1536, height: 1024 }
  },
  {
    slug: "gokturk-district-guide",
    priority: -20,
    published: "2026-11-11",
    updated: "2026-12-09",
    relatedProjects: ["gokturk-kemer-evleri", "vadi-panorama", "hayat-flora"],
    district: "Eyüpsultan",
    coverImage: { src: "/images/blog/gokturk-district-guide.jpg", width: 1185, height: 790 }
  },
  {
    slug: "arsa-payi-land-share",
    priority: -19,
    published: "2026-11-11",
    relatedProjects: ["referans-beylikduzu", "beylikduzu-living", "casablu-vadi"],
    coverImage: { src: "/images/blog/arsa-payi-land-share.jpg", width: 1504, height: 1003 }
  },
  {
    slug: "satis-vaadi-promise-to-sell",
    priority: -18,
    published: "2026-11-11",
    relatedProjects: ["casablu-vadi", "hayat-flora", "referans-pendik"],
    coverImage: { src: "/images/blog/satis-vaadi-promise-to-sell.jpg", width: 1282, height: 855 }
  },
  {
    slug: "title-deed-check-before-buying",
    priority: -17,
    published: "2026-11-11",
    relatedProjects: ["marmara-haven-villa", "tual-comfort", "lotus-yali"],
    coverImage: { src: "/images/blog/title-deed-check-before-buying.jpg", width: 1536, height: 1024 }
  },
  {
    slug: "fisekhane-buyukyali",
    priority: -16,
    published: "2026-11-10",
    updated: "2026-12-09",
    relatedProjects: ["buyukyali", "sea-pearl-atakoy", "alya-konutlari-merkezefendi"],
    coverImage: { src: "/images/blog/fisekhane-buyukyali.jpg", width: 1080, height: 720 }
  },
  {
    slug: "pendik-district-guide",
    priority: -15,
    published: "2026-11-09",
    updated: "2026-12-09",
    relatedProjects: ["referans-pendik", "dragos", "referans-besiktas"],
    district: "Pendik",
    coverImage: { src: "/images/blog/pendik-district-guide.jpg", width: 1536, height: 1024 }
  },
  {
    slug: "besiktas-district-guide",
    priority: -14,
    published: "2026-11-06",
    relatedProjects: ["referans-besiktas", "lotus-sisli", "sea-pearl-atakoy"],
    district: "Beşiktaş",
    coverImage: { src: "/images/blog/besiktas-district-guide.jpg", width: 1400, height: 933 }
  },
  {
    slug: "basaksehir-district-guide",
    priority: -13,
    published: "2026-11-02",
    updated: "2026-12-09",
    relatedProjects: ["vadi-panorama", "mesa-yenikent", "hayat-flora"],
    district: "Başakşehir",
    coverImage: { src: "/images/blog/basaksehir-district-guide.jpg", width: 1425, height: 950 }
  },
  {
    slug: "bakirkoy-atakoy-district-guide",
    priority: -12,
    published: "2026-10-30",
    updated: "2026-12-09",
    relatedProjects: ["sea-pearl-atakoy", "buyukyali", "alya-konutlari-merkezefendi"],
    district: "Bakırköy",
    coverImage: { src: "/images/blog/bakirkoy-atakoy-district-guide.jpg", width: 1536, height: 1024 }
  },
  {
    slug: "kat-irtifaki-vs-kat-mulkiyeti",
    priority: -11,
    published: "2026-10-26",
    updated: "2026-12-09",
    relatedProjects: ["casablu-vadi", "marmara-haven-villa", "lotus-yali"],
    sources: [
      { title: "Kat Mülkiyeti Kanunu (Kanun Numarası: 634)", url: "https://www.mevzuat.gov.tr/MevzuatMetin/1.5.634.pdf" },
    ],
    coverImage: { src: "/images/blog/kat-irtifaki-vs-kat-mulkiyeti.jpg", width: 1282, height: 855 }
  },
  {
    slug: "sisli-district-guide",
    priority: -10,
    published: "2026-10-23",
    relatedProjects: ["lotus-sisli", "referans-besiktas", "buyukyali"],
    district: "Şişli",
    coverImage: { src: "/images/blog/sisli-district-guide.jpg", width: 1265, height: 843 }
  },
  {
    slug: "iskan-occupancy-permit",
    priority: -9,
    published: "2026-10-19",
    updated: "2026-12-09",
    relatedProjects: ["cadde-ispartakule", "lotus-yali", "marmara-haven-villa"],
    sources: [
      { title: "İmar Kanunu (Kanun Numarası: 3194)", url: "https://www.mevzuat.gov.tr/MevzuatMetin/1.5.3194.pdf" },
      { title: "Planlı Alanlar İmar Yönetmeliği", url: "https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=23722&MevzuatTur=7&MevzuatTertip=5" },
    ],
    coverImage: { src: "/images/blog/iskan-occupancy-permit.jpg", width: 1536, height: 1024 }
  },
  {
    slug: "buyukcekmece-district-guide",
    priority: -8,
    published: "2026-10-16",
    relatedProjects: ["lotus-yali", "lotus-manzara-guzelce", "marmara-haven-villa"],
    district: "Büyükçekmece",
    coverImage: { src: "/images/blog/buyukcekmece-district-guide.jpg", width: 1500, height: 1000 }
  },
  {
    slug: "monthly-fees-aidat",
    priority: -7,
    published: "2026-10-13",
    updated: "2026-12-09",
    relatedProjects: ["beylikduzu-living", "sea-pearl-atakoy", "lotus-yali"],
    sources: [
      { title: "Kat Mülkiyeti Kanunu (Kanun Numarası: 634)", url: "https://www.mevzuat.gov.tr/MevzuatMetin/1.5.634.pdf" },
      { title: "7579 sayılı Kanun, Resmî Gazete 22.05.2026", url: "https://www.resmigazete.gov.tr/eskiler/2026/05/20260522-1.htm" },
    ],
    coverImage: { src: "/images/blog/monthly-fees-aidat.jpg", width: 1536, height: 1024 }
  },
  {
    slug: "net-vs-brut-area-turkey",
    priority: -6,
    published: "2026-10-13",
    updated: "2026-12-09",
    relatedProjects: ["lotus-sisli", "cadde-ispartakule", "diamond-marin"],
    sources: [
      { title: "Planlı Alanlar İmar Yönetmeliği", url: "https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=23722&MevzuatTur=7&MevzuatTertip=5" },
    ],
    coverImage: { src: "/images/blog/net-vs-brut-area-turkey.jpg", width: 1536, height: 1024 }
  },
  {
    slug: "emlak-konut-vs-toki",
    priority: -5,
    published: "2026-10-13",
    updated: "2026-12-09",
    relatedProjects: ["buyukyali", "sea-pearl-atakoy", "beylikduzu-living"],
    sources: [
      { title: "Toplu Konut Kanunu (Kanun Numarası: 2985)", url: "https://www.mevzuat.gov.tr/MevzuatMetin/1.5.2985.pdf" },
    ],
    coverImage: { src: "/images/blog/emlak-konut-vs-toki.jpg", width: 1125, height: 750 }
  },
  {
    slug: "apartment-or-villa",
    priority: -4,
    published: "2026-10-12",
    relatedProjects: ["lotus-manzara-guzelce", "lotus-manzara-beylikduzu", "beylikduzu-living"],
    coverImage: { src: "/images/blog/apartment-or-villa.jpg", width: 960, height: 640 }
  },
  {
    slug: "beylikduzu-district-guide",
    priority: -3,
    published: "2026-10-09",
    updated: "2026-12-09",
    relatedProjects: ["diamond-marin", "beylikduzu-living", "lotus-manzara-beylikduzu"],
    district: "Beylikdüzü",
    coverImage: { src: "/images/blog/beylikduzu-district-guide.jpg", width: 1006, height: 671 }
  },
  {
    slug: "off-plan-or-ready",
    priority: -2,
    published: "2026-10-07",
    relatedProjects: ["diamond-marin", "beylikduzu-living", "lotus-yali"],
    coverImage: { src: "/images/blog/off-plan-or-ready.jpg", width: 1327, height: 885 }
  },
  {
    slug: "gross-vs-net-area",
    priority: -1,
    published: "2026-10-01",
    updated: "2026-12-09",
    relatedProjects: ["beylikduzu-living", "lotus-sisli", "cadde-ispartakule"],
    sources: [
      { title: "Planlı Alanlar İmar Yönetmeliği", url: "https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=23722&MevzuatTur=7&MevzuatTertip=5" },
    ],
    coverImage: { src: "/images/blog/gross-vs-net-area.jpg", width: 1536, height: 1024 }
  },
  {
    slug: "real-estate-in-turkey",
    priority: 0,
    published: "2026-09-23",
    updated: "2026-10-07",
    relatedProjects: ["beylikduzu-living", "diamond-marin", "lotus-sisli"],
    coverImage: { src: "/images/blog/real-estate-in-turkey.jpg", width: 1536, height: 1024 }
  },
  {
    slug: "citizenship-by-real-estate",
    priority: 1,
    published: "2026-09-23",
    updated: "2026-10-07",
    relatedProjects: ["marmara-haven-villa", "lotus-manzara-guzelce", "diamond-marin"],
    coverImage: { src: "/images/blog/citizenship-by-real-estate.jpg", width: 1536, height: 1024 }
  },
  {
    slug: "about-turkey",
    priority: 2,
    published: "2026-09-23",
    updated: "2026-10-07",
    relatedProjects: ["beylikduzu-living", "lotus-yali", "marmara-haven-villa"],
    coverImage: { src: "/images/blog/about-turkey.jpg", width: 1536, height: 1024 }
  },
  {
    slug: "about-istanbul",
    priority: 3,
    published: "2026-09-23",
    updated: "2026-10-07",
    relatedProjects: ["beylikduzu-living", "lotus-yali", "lotus-sisli"],
    coverImage: { src: "/images/blog/about-istanbul.jpg", width: 1536, height: 1024 }
  },
  {
    slug: "life-in-turkey",
    priority: 4,
    published: "2026-09-23",
    updated: "2026-10-07",
    relatedProjects: ["lotus-manzara-beylikduzu", "lotus-koru-2", "lotus-yali"],
    coverImage: { src: "/images/blog/life-in-turkey.jpg", width: 1536, height: 1024 }
  },
  {
    slug: "buying-property-and-tapu",
    priority: 5,
    published: "2026-09-23",
    updated: "2026-10-07",
    relatedProjects: ["lotus-koru-2", "cadde-ispartakule", "lotus-manzara-guzelce"],
    coverImage: { src: "/images/blog/buying-property-and-tapu.jpg", width: 1536, height: 1024 }
  },
  {
    slug: "taxes-and-tapu-fees",
    priority: 6,
    published: "2026-09-23",
    updated: "2026-12-12",
    relatedProjects: ["lotus-yali", "lotus-koru-2", "beylikduzu-living"],
    sources: [
      { title: "Harçlar Kanunu (Kanun Numarası: 492)", url: "https://www.mevzuat.gov.tr/MevzuatMetin/1.5.492.pdf" },
      { title: "Emlak Vergisi Kanunu (Kanun Numarası: 1319)", url: "https://www.mevzuat.gov.tr/MevzuatMetin/1.5.1319.pdf" },
      { title: "7566 sayılı Kanun, Resmî Gazete 19.12.2025, sayı 33112", url: "https://www.resmigazete.gov.tr/eskiler/2025/12/20251219-1.htm" },
      { title: "Vergi Usul Kanunu Genel Tebliği (Sıra No: 599), Resmî Gazete 24.11.2026", url: "https://www.resmigazete.gov.tr/eskiler/2026/11/20261124-3.htm" },
      { title: "GİB, 2026 Değerli Konut Vergisi Rehberi", url: "https://cdn.gib.gov.tr/api/gibportal-file/file/getFileResources?objectKey=arsiv%2Ffileadmin%2Fbeyannamerehberi%2F2026%2F2026_Degerli_Konut_Vergisi_Rehberi.pdf" },
      { title: "Taşınmaz Ticareti Hakkında Yönetmelikte Değişiklik, Resmî Gazete 01.10.2026", url: "https://www.resmigazete.gov.tr/eskiler/2026/10/20261001-1-1.htm" },
    ],
    coverImage: { src: "/images/blog/taxes-and-tapu-fees.jpg", width: 1536, height: 1024 }
  },
  {
    slug: "real-estate-valuation",
    priority: 7,
    published: "2026-09-23",
    updated: "2026-10-07",
    relatedProjects: ["marmara-haven-villa", "lotus-manzara-beylikduzu", "diamond-marin"],
    coverImage: { src: "/images/blog/real-estate-valuation.jpg", width: 1536, height: 1024 }
  },
  {
    slug: "citizenship-investment-laws",
    priority: 8,
    published: "2026-09-23",
    updated: "2026-10-07",
    relatedProjects: ["marmara-haven-villa", "lotus-sisli", "lotus-manzara-guzelce"],
    coverImage: { src: "/images/blog/citizenship-investment-laws.jpg", width: 1536, height: 1024 }
  },
  {
    slug: "real-estate-market-trends",
    priority: 9,
    published: "2026-09-23",
    updated: "2026-10-07",
    relatedProjects: ["diamond-marin", "beylikduzu-living", "lotus-sisli"],
    coverImage: { src: "/images/blog/real-estate-market-trends.jpg", width: 1536, height: 1024 }
  }
];

export function getBlogPostBySlug(slug: string): BlogPost | undefined {
  return blogPosts.find((p) => p.slug === slug);
}

export function getSortedBlogPosts(): BlogPost[] {
  return [...blogPosts].sort((a, b) => a.priority - b.priority);
}
