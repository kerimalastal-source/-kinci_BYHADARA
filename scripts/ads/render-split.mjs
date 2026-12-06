// "Split" ad layout (owner 2026-10-22, from a reference he sent): ivory page, HADARA logo, a big Arabic
// headline with the English line under it, a small gold project label, two photos side by side, and a
// one-line footer (website | call to action). Little text, photos do the work.
//   GLOBAL_NM=/opt/node22/lib/node_modules node scripts/ads/render-split.mjs [id ...]
import { createRequire } from "module";
import path from "path";
import fs from "fs";
import { execFileSync } from "child_process";
const require = createRequire(process.env.GLOBAL_NM + "/");
const { chromium } = require("playwright");

const HERE = path.dirname(new URL(import.meta.url).pathname);
const REPO = path.resolve(HERE, "../..");
const OUT = path.join(HERE, "gulf-2026-10", "split");
const font = (f) => `file://${REPO}/scripts/social/fonts/${f}`;
const img = (p) => `file://${REPO}/public/images/projects/${p}`;

const ADS = [
  {
    id: "villa",
    ar: "فيلا بإطلالة بحرية كاملة<br>في إسطنبول",
    en: "Full Sea View Villa in Istanbul",
    label: "MARMARA HAVEN VILLA",
    // Owner 2026-10-22: the price on the image filters out people who cannot afford it.
    price: { ar: "بسعر يبدأ من 1.55 مليون دولار", en: "FROM US$1.55M" },
    // Owner 2026-10-22: the total area beside the headline, eye-catching but without a circle.
    badge: { num: "576", unit: "m²", ar: "المساحة الإجمالية", en: "TOTAL AREA" },
    photos: [
      { src: img("marmara-haven-villa/dusk-pool.jpg"), pos: "34% 66%", size: "auto 128%" },
      { src: img("marmara-haven-villa/terrace.jpg"), pos: "45% 64%", size: "auto 160%" },
    ],
    cta: ["Book a Private Viewing", "احجز معاينة خاصة"],
  },
  // Istanbul villa campaign (owner 2026-11-02: "the same Gulf ad design, aimed at Istanbul", then "one
  // design per language": Arabic only, English only, Russian only). Same layout and photos as "villa".
  {
    id: "villa-ar",
    dir: "istanbul-2026-11",
    lang: "ar",
    ar: "فيلا بإطلالة بحرية كاملة في إسطنبول<br>مناسبة للجنسية التركية",
    en: "5 غرف نوم · صالونان · 7 حمّامات · مسبح خاص",
    label: "MARMARA HAVEN VILLA",
    price: { ar: "بسعر يبدأ من 1.55 مليون دولار" },
    badge: { num: "576", unit: "m²", ar: "المساحة الإجمالية" },
    badge2: { num: "637", unit: "m²", ar: "مساحة الأرض" },
    photos: [
      { src: img("marmara-haven-villa/dusk-pool.jpg"), pos: "34% 66%", size: "auto 128%" },
      { src: img("marmara-haven-villa/terrace.jpg"), pos: "45% 64%", size: "auto 160%" },
    ],
    cta: ["", "احجز معاينة خاصة"],
  },
  {
    id: "villa-en",
    dir: "istanbul-2026-11",
    lang: "en",
    ar: "Full Sea View Villa in Istanbul<br>Eligible for Turkish Citizenship",
    en: "5 Bedrooms · 2 Living Rooms · 7 Bathrooms · Private Pool",
    label: "MARMARA HAVEN VILLA",
    price: { ar: "From US$1.55 million" },
    badge: { num: "576", unit: "m²", ar: "Total area" },
    badge2: { num: "637", unit: "m²", ar: "Land area" },
    photos: [
      { src: img("marmara-haven-villa/dusk-pool.jpg"), pos: "34% 66%", size: "auto 128%" },
      { src: img("marmara-haven-villa/terrace.jpg"), pos: "45% 64%", size: "auto 160%" },
    ],
    cta: ["", "Book a Private Viewing"],
  },
  {
    id: "villa-ru",
    dir: "istanbul-2026-11",
    lang: "ru",
    ar: "Вилла с панорамным видом на море<br>в Стамбуле, подходит<br>для гражданства Турции",
    en: "5 спален · 2 гостиные · 7 санузлов · частный&nbsp;бассейн",
    label: "MARMARA HAVEN VILLA",
    price: { ar: "Цена от 1,55 млн долларов США" },
    badge: { num: "576", unit: "m²", ar: "Общая площадь" },
    badge2: { num: "637", unit: "m²", ar: "Площадь участка" },
    photos: [
      { src: img("marmara-haven-villa/dusk-pool.jpg"), pos: "34% 66%", size: "auto 128%" },
      { src: img("marmara-haven-villa/terrace.jpg"), pos: "45% 64%", size: "auto 160%" },
    ],
    cta: ["", "Записаться на просмотр"],
  },
  // Gulf villa campaign after 2026-11-06 (owner: one Arabic ad set and one English ad set, each with its own
  // design, and the two living rooms in the image and the text). Same approved layout as the Istanbul ads;
  // the second photo is the living room that opens onto the sea instead of the roof terrace.
  {
    id: "villa-ar",
    dir: "gulf-2026-11",
    lang: "ar",
    ar: "فيلا بإطلالة بحرية كاملة في إسطنبول<br>مناسبة للجنسية التركية",
    en: "5 غرف نوم · صالونان · 7 حمّامات · مسبح خاص",
    label: "MARMARA HAVEN VILLA",
    price: { ar: "بسعر يبدأ من 1.55 مليون دولار" },
    badge: { num: "576", unit: "m²", ar: "المساحة الإجمالية" },
    badge2: { num: "637", unit: "m²", ar: "مساحة الأرض" },
    photos: [
      { src: img("marmara-haven-villa/dusk-pool.jpg"), pos: "34% 66%", size: "auto 128%" },
      { src: img("marmara-haven-villa/living-sea.jpg"), pos: "12% 80%", size: "auto 122%" },
    ],
    cta: ["", "احجز معاينة خاصة"],
  },
  {
    id: "villa-en",
    dir: "gulf-2026-11",
    lang: "en",
    ar: "Full Sea View Villa in Istanbul<br>Eligible for Turkish Citizenship",
    en: "5 Bedrooms · 2 Living Rooms · 7 Bathrooms · Private Pool",
    label: "MARMARA HAVEN VILLA",
    price: { ar: "From US$1.55 million" },
    badge: { num: "576", unit: "m²", ar: "Total area" },
    badge2: { num: "637", unit: "m²", ar: "Land area" },
    photos: [
      { src: img("marmara-haven-villa/dusk-pool.jpg"), pos: "34% 66%", size: "auto 128%" },
      { src: img("marmara-haven-villa/living-sea.jpg"), pos: "12% 80%", size: "auto 122%" },
    ],
    cta: ["", "Book a Private Viewing"],
  },
  {
    id: "plan",
    // Owner 2026-10-22: a 30/30 plan exists nowhere else, so the ad must say where (Istanbul + the flag).
    ar: "شقتك في إسطنبول<br>ادفع 30% والباقي على 30 شهراً",
    en: "Istanbul homes: 30% now, the rest over 30 months",
    // Owner 2026-10-22: only "from US$200,000" in big type, and no Istanbul/flag line (the headline says Istanbul).
    // Owner 2026-10-22: the down payment as the filter.
    price: { ar: "دفعة أولى تبدأ من 100 ألف دولار", en: "Down payment from US$100,000", big: true, stack: true },
    photos: [
      // Owner 2026-10-22: one wide photo of the project with its garden, so it shows properly.
      { src: img("beylikduzu-living/central-garden.jpg"), pos: "42% center" },
    ],
    cta: ["Message us on WhatsApp", "راسلنا عبر واتساب"],
  },
  {
    id: "citizenship",
    ar: "الجنسية التركية<br>عبر الاستثمار العقاري",
    en: "Turkish Citizenship through Real Estate",
    label: "ONE OR MORE PROPERTIES · ISTANBUL",
    price: { ar: "بقيمة إجمالية 400 ألف دولار فأكثر", en: "US$400,000+ IN TOTAL" },
    photos: [
      { src: img("sea-pearl-atakoy/from-the-sea.jpg"), pos: "22% center" },
      { src: img("sea-pearl-atakoy/sea-terrace.jpg"), pos: "center center" },
    ],
    cta: ["Message us on WhatsApp", "راسلنا عبر واتساب"],
  },
  // Owner 2026-11-02: a villa + citizenship test for Arab towns in Israel, Arabic-only text and design.
  // Owner 2026-11-02: the villa headline must say plainly that it suits Turkish citizenship, word for word.
  {
    id: "villa-ar-cit",
    dir: "israel-2026-11",
    lang: "ar",
    ar: "فيلا بإطلالة بحرية كاملة في إسطنبول<br>مناسبة للجنسية التركية",
    en: "5 غرف نوم · صالونان · 7 حمّامات · مسبح خاص",
    label: "MARMARA HAVEN VILLA",
    price: { ar: "بسعر يبدأ من 1.55 مليون دولار" },
    badge: { num: "576", unit: "m²", ar: "المساحة الإجمالية" },
    // Owner 2026-11-02: the land area under the total area.
    badge2: { num: "637", unit: "m²", ar: "مساحة الأرض" },
    photos: [
      { src: img("marmara-haven-villa/dusk-pool.jpg"), pos: "34% 66%", size: "auto 128%" },
      { src: img("marmara-haven-villa/terrace.jpg"), pos: "45% 64%", size: "auto 160%" },
    ],
    cta: ["", "احجز معاينة خاصة"],
  },
  {
    id: "citizenship-ar",
    dir: "israel-2026-11",
    lang: "ar",
    ar: "الجنسية التركية<br>عبر الاستثمار العقاري",
    en: "بعقار واحد أو أكثر في إسطنبول",
    label: "ONE OR MORE PROPERTIES · ISTANBUL",
    price: { ar: "بقيمة إجمالية 400 ألف دولار فأكثر" },
    photos: [
      // Owner 2026-11-02: one photo from Mesa Yenikent and one from Vadi Panorama.
      { src: img("mesa-yenikent/cover-park.jpg"), pos: "45% center" },
      { src: img("vadi-panorama/central-garden.jpg"), pos: "60% center" },
    ],
    cta: ["", "راسلنا عبر واتساب"],
  },
  // Owner 2026-11-06: an Istanbul projects ad "pay 30% and the rest over 48 months", one design in Arabic and
  // one in English (iPhone, 35-60, phone language Arabic, Hebrew or English).
  {
    id: "plan48-ar",
    dir: "plan48-2026-11",
    lang: "ar",
    // Owner 2026-11-06: a Turkish passport on the left with "suitable for Turkish citizenship" in bold under it.
    passport: "مناسب للجنسية<br>التركية",
    // Owner 2026-11-06: the real passport photo he sent, not a drawing (background tinted to the ad's ivory).
    passportImg: "plan48-2026-11/passport.jpg",
    ar: "ادفع 30% والباقي<br>على 48 شهراً",
    en: "شقتك في إسطنبول، في مشاريع مختارة",
    label: "SELECTED PROJECTS · ISTANBUL",
    photos: [{ src: img("beylikduzu-living/central-garden.jpg"), pos: "42% center" }],
    cta: ["", "راسلنا عبر واتساب"],
  },
  {
    id: "plan48-en",
    dir: "plan48-2026-11",
    lang: "en",
    passport: "Eligible for<br>Turkish Citizenship",
    passportImg: "plan48-2026-11/passport.jpg",
    ar: "Pay 30% Now,<br>the Rest over 48 Months",
    en: "Your home in Istanbul, in selected projects",
    label: "SELECTED PROJECTS · ISTANBUL",
    photos: [{ src: img("beylikduzu-living/central-garden.jpg"), pos: "42% center" }],
    cta: ["", "Message us on WhatsApp"],
  },
  {
    id: "plan40",
    // Owner 2026-10-25: website-traffic ad for the Referans plan (40% down, balance over 24 to 36 months),
    // so the headline says "up to 36 months" and the label says selected projects, not all of them.
    ar: "شقتك في إسطنبول<br>ادفع 40% والباقي حتى 36 شهراً",
    en: "Istanbul homes: 40% down, the rest up to 36 months",
    label: "SELECTED PROJECTS · ISTANBUL",
    photos: [
      { src: img("referans-pendik/blocks-sea-view.jpg"), pos: "center center" },
      { src: img("referans-besiktas/aerial-courtyard.jpg"), pos: "center center" },
    ],
    cta: ["Explore the Projects", "تصفّح المشاريع"],
  },
  // Villa push after the price cut (owner 2026-11-21: "we must sell it as soon as possible"; "strike 1,550 and
  // write the new price 1,450,000 so it shows we came down"). One flexible ad per language set with three
  // different angles (lesson 11): family, citizenship, sea lifestyle. Same approved split layout.
  ...[
    { lang: "ar", was: "1,550,000 دولار", now: "السعر الجديد 1,450,000 دولار", cta: "احجز معاينة خاصة",
      area: ["المساحة الإجمالية", "مساحة الأرض"],
      family: ["فيلا عائلية بإطلالة بحرية<br>كاملة في إسطنبول", "5 غرف نوم · صالونان · 7 حمّامات · مسبح خاص"],
      citizen: ["فيلا بإطلالة بحرية<br>كاملة في إسطنبول", "لك ولعائلتك · 5 غرف نوم · صالونان · مسبح خاص"],
      sea: ["فيلتك على البحر<br>في إسطنبول", "مسبح خاص · تراس على السطح · مصعد · منزل ذكي"],
      passport: "مناسبة للجنسية<br>التركية" },
    { lang: "en", was: "US$1,550,000", now: "New price US$1,450,000", cta: "Book a Private Viewing",
      area: ["Total area", "Land area"],
      family: ["A Family Villa with a<br>Full Sea View in Istanbul", "5 Bedrooms · 2 Living Rooms · 7 Bathrooms · Private Pool"],
      citizen: ["A Full Sea View Villa<br>in Istanbul", "For your family · 5 Bedrooms · 2 Living Rooms · Pool"],
      sea: ["Your Villa by the Sea<br>in Istanbul", "Private pool · Roof terrace · Lift · Smart home"],
      passport: "Eligible for<br>Turkish Citizenship" },
  ].flatMap((t) => {
    const base = { dir: "villa-2026-11", storyBleed: true, lang: t.lang, label: "MARMARA HAVEN VILLA", cta: ["", t.cta], price: { was: t.was, ar: t.now } };
    const badge = { num: "576", unit: "m²", ar: t.area[0] }, badge2 = { num: "637", unit: "m²", ar: t.area[1] };
    return [
      { ...base, id: `family-${t.lang}`, ar: t.family[0], en: t.family[1], badge, badge2,
        // Owner 2026-11-21 (review): two empty rooms read as "not ready"; keep the sea living room, add the lawn and pool.
        photos: [{ src: img("marmara-haven-villa/living-sea.jpg"), pos: "12% 80%", size: "auto 122%", story: { pos: "8% center" } }, { src: img("marmara-haven-villa/private-pool.jpg"), pos: "center 70%", story: { pos: "70% center" } }] },
      // Owner 2026-11-29 (review, lesson 21): a second family version with other villa photos, kept paused
      // in the same ad set and switched on only if the first one tires.
      { ...base, id: `family2-${t.lang}`, ar: t.family[0], en: t.family[1], badge, badge2,
        photos: [{ src: img("marmara-haven-villa/kitchen-island.jpg"), pos: "center 60%", story: { pos: "center center" } }, { src: img("marmara-haven-villa/drone.jpg"), pos: "45% center", story: { pos: "42% center" } }] },
      { ...base, id: `citizen-${t.lang}`, ar: t.citizen[0], en: t.citizen[1], passport: t.passport, passportImg: "plan48-2026-11/passport.jpg",
        // Owner 2026-11-21: two photos like the old ad, the villa and the sea. garden-wide has a power line across
        // the villa and the owner prefers the sea by day to the sunset: the whole villa from the front drone shot,
        // beside the daylight sea over the pool from the balcony (cropped past the utility pole on the left).
        photos: [{ src: img("marmara-haven-villa/drone-front.jpg"), pos: "42% center", story: { pos: "40% center" } }, { src: img("marmara-haven-villa/balcony-pool.jpg"), pos: "100% 45%", size: "auto 145%", story: { pos: "100% center" } }] },
      { ...base, id: `sea-${t.lang}`, ar: t.sea[0], en: t.sea[1], badge, badge2,
        photos: [{ src: img("marmara-haven-villa/dusk-pool.jpg"), pos: "34% 66%", size: "auto 128%", story: { pos: "40% center" } }, { src: img("marmara-haven-villa/terrace.jpg"), pos: "45% 64%", size: "auto 160%", story: { pos: "45% 85%", size: "auto 140%" } }] },
    ];
  }),
  // Owner 2026-12-06 (new villa campaign, lesson 28): two fresh family angles kept ready to swap in when the
  // proven family ad tires (~day 7). Arabic only, same layout, price and area badges.
  ...(() => {
    const base = { dir: "villa-2026-12", storyBleed: true, lang: "ar", label: "MARMARA HAVEN VILLA", cta: ["", "احجز معاينة خاصة"],
      price: { was: "1,550,000 دولار", ar: "السعر الجديد 1,450,000 دولار" },
      badge: { num: "576", unit: "m²", ar: "المساحة الإجمالية" }, badge2: { num: "637", unit: "m²", ar: "مساحة الأرض" } };
    return [
      { ...base, id: "ready-ar", ar: "فيلا عائلية جاهزة للسكن<br>في إسطنبول", en: "4 طوابق · مصعد · 5 غرف نوم · مسبح خاص",
        photos: [{ src: img("marmara-haven-villa/entrance.jpg"), pos: "center 60%", story: { pos: "center center" } }, { src: img("marmara-haven-villa/pool-deck.jpg"), pos: "30% center", story: { pos: "35% center" } }] },
      { ...base, id: "space-ar", ar: "مساحة لكل العائلة<br>على أربعة طوابق", en: "5 غرف نوم · صالونان · 7 حمّامات · تراس على السطح",
        photos: [{ src: img("marmara-haven-villa/bedroom-sea.jpg"), pos: "70% 60%", story: { pos: "70% center" } }, { src: img("marmara-haven-villa/roof-terrace.jpg"), pos: "40% center", story: { pos: "40% center" } }] },
    ];
  })(),
];

const css = (w, h, story) => `
@font-face{font-family:Inter;font-weight:500;src:url(${font("inter-500.ttf")})}
@font-face{font-family:Inter;font-weight:600;src:url(${font("inter-600.ttf")})}
@font-face{font-family:Inter;font-weight:700;src:url(${font("inter-700.ttf")})}
@font-face{font-family:Plex;font-weight:700;src:url(${font("plex-700.ttf")})}
*{margin:0;box-sizing:border-box}
body{width:${w}px;height:${h}px;overflow:hidden;background:#f7f5f0;color:#0f2b21;font-family:Inter,sans-serif;display:flex;flex-direction:column;padding:${story ? "200px 0 290px" : "46px 0 0"}}
.head{padding:0 56px;display:flex;align-items:center;gap:28px}
.brand{display:flex;align-items:center;gap:14px;flex:none}
.brand img{height:${story ? 76 : 64}px}
.brand b{display:block;font-weight:700;font-size:${story ? 34 : 30}px;letter-spacing:5px;line-height:1}
.brand i{display:block;font-style:normal;font-weight:600;font-size:${story ? 14 : 12}px;letter-spacing:6px;color:#a8853a;margin-top:8px}
.rule{flex:1;height:2px;background:linear-gradient(90deg,#c9a24b,rgba(201,162,75,.35))}
.ar{margin-top:${story ? 40 : 26}px;padding:0 50px;font-family:Plex;font-weight:700;font-size:${story ? 88 : 76}px;line-height:1.22;text-align:center;direction:rtl}
.en{margin-top:${story ? 18 : 12}px;padding:0 50px;font-weight:600;line-height:1.25;font-size:${story ? 46 : 40}px;letter-spacing:-.3px;text-align:center}
.label{margin:${story ? "30px 56px 34px" : "20px 56px 24px"};display:flex;align-items:center;gap:22px;color:#a8853a;font-weight:600;font-size:${story ? 23 : 21}px;letter-spacing:5px;white-space:nowrap}
.lab{display:flex;align-items:center;gap:14px}.lab svg{height:${story ? 26 : 24}px;width:auto;border-radius:3px;box-shadow:0 0 0 1px rgba(15,43,33,.12)}
.hero{display:flex;align-items:center;gap:${story ? 22 : 18}px;padding:0 0 0 56px;margin-top:${story ? 34 : 22}px}
.hero .ht{flex:1;min-width:0}.hero .ar{margin-top:0;padding:0 44px 0 0}.hero .en{padding:0 44px 0 0}
.seal{flex:none;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:${story ? "6px 34px 6px 0" : "4px 30px 4px 0"};border-right:3px solid #c9a24b;color:#0f2b21}
.seal .sa{font-family:Plex;font-weight:700;font-size:${story ? 36 : 31}px;color:#94742c;line-height:1.2}
.seal b{font-weight:700;font-size:${story ? 96 : 84}px;line-height:1;letter-spacing:-2px;margin:${story ? 8 : 6}px 0}
.seal b i{font-style:normal;font-weight:600;font-size:.4em;margin-left:5px;vertical-align:1.05em;letter-spacing:0}
.seal .sd{width:70%;height:2px;background:rgba(201,162,75,.45);margin:${story ? 14 : 10}px 0}
.seal b.b2{margin-bottom:0}
.pp{flex:none;display:flex;flex-direction:column;align-items:center;gap:${story ? 16 : 12}px;padding:${story ? "6px 34px 6px 0" : "4px 28px 4px 0"};border-right:3px solid #c9a24b}
.pp img{width:${story ? 290 : 250}px;height:auto}
.pp svg{width:${story ? 190 : 160}px;height:auto;filter:drop-shadow(0 10px 18px rgba(60,10,20,.25))}
.pp .ppl{font-family:Plex,sans-serif;font-weight:700;font-size:${story ? 36 : 31}px;line-height:1.25;color:#7a1726;text-align:center;direction:rtl}
body.lang-en .pp .ppl{font-family:Inter,sans-serif;direction:ltr;font-size:${story ? 30 : 26}px;letter-spacing:.2px}
.seal .se{font-weight:600;font-size:${story ? 16 : 14}px;letter-spacing:4px;color:#a8853a}
.price{align-self:center;margin-top:${story ? 30 : 20}px;display:flex;align-items:center;gap:${story ? 20 : 18}px;padding:${story ? "12px 34px" : "10px 30px"};border:2px solid #c9a24b;border-radius:99px;background:#fbf3df;white-space:nowrap}
.price .pa{font-family:Plex;font-weight:700;font-size:${story ? 34 : 30}px;line-height:1.3;direction:rtl}
.price .pe{font-weight:700;font-size:${story ? 27 : 24}px;letter-spacing:1px}
.price.big{margin:${story ? "34px 0 40px" : "22px 0 28px"};padding:${story ? "14px 46px" : "12px 46px"}}
.price.big .pa{font-size:48px}
.price.big .pe{font-size:40px;letter-spacing:0}
.price.big .pb{height:46px}
.price.stack{flex-direction:column;gap:2px;border-radius:30px;padding:${story ? "14px 50px 16px" : "12px 46px 14px"}}
.price.stack .pb{display:none}
.price.stack .pe{font-size:34px;font-weight:600}
/* Owner 2026-11-21: the old villa price struck through above the new one, so the cut is obvious. */
.price.was{flex-direction:column;gap:2px;border-radius:34px;padding:${story ? "14px 56px 18px" : "12px 52px 16px"}}
.price.was .pw{font-weight:600;font-size:${story ? 42 : 38}px;color:#7d7a70;line-height:1.25}
.price.was .pw s{text-decoration-color:#b3261e;text-decoration-thickness:3px}
body.lang-ar .price.was .pw{font-family:Plex,sans-serif;direction:rtl}
.price.was .pa{font-size:${story ? 62 : 56}px;color:#0f2b21;line-height:1.2}
.price .pb{width:2px;height:${story ? 34 : 30}px;background:#c9a24b}
.label::before,.label::after{content:"";flex:1;height:2px;background:#c9a24b;opacity:.75}
.photos{flex:1;display:grid;grid-template-columns:1fr 1fr;gap:8px;min-height:0}
.photos div{background-size:cover}
/* Story/reels with storyBleed (owner 2026-11-21: "the photo is the main thing"): the photos run down to the
   bottom edge. The Reels UI covers the bottom third, so no text sits there; the WhatsApp button is the CTA. */
body.bleed{padding-bottom:0}
body.bleed .foot{display:none}
.foot{display:flex;align-items:center;gap:26px;white-space:nowrap;padding:0 56px;height:${story ? 110 : 96}px;flex:none}
.foot .w{font-weight:500;font-size:27px;letter-spacing:1.5px}
.foot .sep{width:2px;height:46px;background:#c9a24b}
.foot .c{margin-left:auto;display:flex;align-items:center;gap:14px;font-weight:600;font-size:27px}
.foot .c .a{font-family:Plex;font-weight:700;font-size:29px;color:#0f2b21}
.foot .c .bar{color:#c9a24b}
body.lang-ru .ar,body.lang-ru .pa,body.lang-ru .sa,body.lang-ru .foot .c .a,body.lang-en .ar,body.lang-en .pa,body.lang-en .sa,body.lang-en .foot .c .a{font-family:Inter,sans-serif;direction:ltr}
body.lang-ru .ar,body.lang-en .ar{letter-spacing:-1px;line-height:1.15}
body.lang-ru .sa,body.lang-en .sa{font-weight:700;font-size:${story ? 28 : 24}px;letter-spacing:2px;text-transform:uppercase}
body.lang-ru .sa{letter-spacing:.5px}
body.lang-ru .price .pa,body.lang-en .price .pa{font-weight:700;letter-spacing:.3px}
body.lang-ar .en{font-family:Plex,sans-serif;direction:rtl;letter-spacing:0}
`;

// Turkish flag (official proportions).
const FLAG = '<svg viewBox="0 0 1200 800" xmlns="http://www.w3.org/2000/svg"><rect width="1200" height="800" fill="#e30a17"/><circle cx="425" cy="400" r="200" fill="#fff"/><circle cx="475" cy="400" r="160" fill="#e30a17"/><path fill="#fff" d="M583.334 400l180.901 58.779-111.804-153.885v190.212l111.804-153.885z"/></svg>';
// A plain, stylised Turkish passport cover (burgundy, gold lettering, crescent and star) for citizenship ads;
// no personal data page, just the cover as an illustration.
const PASSPORT = '<svg viewBox="0 0 300 420" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="pg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8a1c2b"/><stop offset="1" stop-color="#5c0f1b"/></linearGradient></defs><rect x="6" y="6" width="288" height="408" rx="18" fill="#000" opacity=".18"/><rect width="288" height="408" rx="18" fill="url(#pg)"/><rect x="10" width="6" height="408" fill="#000" opacity=".12"/><g fill="#d9b25a" font-family="Inter,sans-serif" font-weight="700" text-anchor="middle"><text x="144" y="62" font-size="21" letter-spacing="1.5">TÜRKİYE</text><text x="144" y="90" font-size="17" letter-spacing="1.5">CUMHURİYETİ</text><ellipse cx="144" cy="196" rx="62" ry="72" fill="none" stroke="#d9b25a" stroke-width="4"/><circle cx="132" cy="196" r="34"/><circle cx="142" cy="196" r="27" fill="#7a1726"/><path d="M178 196l-24.7 8 15.3-21v26l-15.3-21z"/><text x="144" y="318" font-size="26" letter-spacing="4">PASAPORT</text><text x="144" y="348" font-size="16" letter-spacing="4">PASSPORT</text><rect x="125" y="368" width="38" height="24" rx="4" fill="none" stroke="#d9b25a" stroke-width="3"/><circle cx="144" cy="380" r="7" fill="none" stroke="#d9b25a" stroke-width="3"/></g></svg>';
const html = (a, w, h, story, prepped) => `<!doctype html><html><head><meta charset="utf-8"><style>${css(w, h, story)}</style></head><body class="${a.lang ? "lang-" + a.lang : ""}${story && a.storyBleed ? " bleed" : ""}">
<div class="head"><div class="brand"><img src="file://${REPO}/public/logo-dark.png"><div><b>HADARA</b><i>REAL ESTATE</i></div></div><div class="rule"></div></div>
${a.passport ? `<div class="hero"><div class="pp">${a.passportImg ? `<img src="file://${path.join(HERE, a.passportImg)}">` : PASSPORT}<span class="ppl">${a.passport}</span></div><div class="ht"><div class="ar">${a.ar}</div><div class="en">${a.en}</div></div></div>` : a.badge ? `<div class="hero"><div class="seal"><span class="sa">${a.badge.ar}</span><b dir="ltr">${a.badge.num}<i>${a.badge.unit}</i></b>${a.badge.en ? `<span class="se">${a.badge.en}</span>` : ""}${a.badge2 ? `<span class="sd"></span><span class="sa">${a.badge2.ar}</span><b class="b2" dir="ltr">${a.badge2.num}<i>${a.badge2.unit}</i></b>` : ""}</div><div class="ht"><div class="ar">${a.ar}</div><div class="en">${a.en}</div></div></div>` : `<div class="ar">${a.ar}</div><div class="en">${a.en}</div>`}
${a.price ? `<div class="price${a.price.big ? " big" : ""}${a.price.stack ? " stack" : ""}${a.price.was ? " was" : ""}">${a.price.was ? `<span class="pw"><s>${a.price.was}</s></span>` : ""}<span class="pa">${a.price.ar}</span>${a.price.en ? `<span class="pb"></span><span class="pe">${a.price.en}</span>` : ""}</div>` : ""}
${a.label ? `<div class="label">${a.flag ? `<span class="lab">${FLAG}<span>${a.label}</span></span>` : a.label}</div>` : ""}
<div class="photos"${a.photos.length === 1 ? ' style="grid-template-columns:1fr"' : ""}>${a.photos.map((p, i) => (prepped ? `<div style="background-image:url('file://${prepped[i]}');background-size:100% 100%"></div>` : `<div data-src="${p.src.replace("file://", "")}" data-pos="${(story && p.story?.pos) || p.pos}" data-size="${story && p.story ? p.story.size || "" : p.size || ""}"></div>`)).join("")}</div>
<div class="foot"><span class="w">hadararealestate.com</span><span class="sep"></span><span class="c"><span class="a">${a.cta[1]}</span>${a.cta[0] ? `<span class="bar">|</span><span>${a.cta[0]}</span>` : ""}</span></div>
</body></html>`;

// High resolution (owner 2026-10-22: "highest quality"): render at 2x (2160 wide) and feed each photo
// pre-cropped to its exact pixel size, so the browser never stretches a photo.
const SCALE = 2;
const PREP = path.join(OUT, "_prep");
fs.mkdirSync(PREP, { recursive: true });
const imgSize = (f) => execFileSync("python3", ["-I", "-c", "import sys;from PIL import Image;print(*Image.open(sys.argv[1]).size)", f]).toString().trim().split(" ").map(Number);
// CSS background math: where the photo sits in its box, turned into a crop of the source image.
function crop(src, pos, size, box) {
  const [iw, ih] = imgSize(src);
  const pct = (v) => (v === "center" ? 50 : parseFloat(v));
  const [px, py] = pos.split(" ").map(pct);
  let rw, rh;
  if (size) { rh = (box.h * parseFloat(size.split(" ")[1])) / 100; rw = (iw * rh) / ih; }
  else { const k = Math.max(box.w / iw, box.h / ih); rw = iw * k; rh = ih * k; }
  const k = rw / iw;
  const ox = ((box.w - rw) * px) / 100, oy = ((box.h - rh) * py) / 100;
  return [-ox / k, -oy / k, box.w / k, box.h / k];
}

const b = await chromium.launch();
const only = process.argv.slice(2);
for (const a of ADS.filter((x) => !only.length || only.includes(x.id) || only.includes(`${x.dir}/${x.id}`))) {
  for (const [w, h, story, suffix] of [[1080, 1350, false, "feed"], [1080, 1920, true, "story"]]) {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: SCALE });
    const dir = a.dir ? path.join(HERE, a.dir) : OUT;
    fs.mkdirSync(dir, { recursive: true });
    const f = path.join(dir, `${a.id}-${suffix}.html`);
    fs.writeFileSync(f, html(a, w, h, story));
    await p.goto("file://" + f);
    await p.waitForTimeout(400);
    // Shrink a headline that wraps: the Arabic keeps its own line breaks, the English stays on one line.
    await p.evaluate(() => {
      const fit = (el, lines) => {
        const lh = () => parseFloat(getComputedStyle(el).lineHeight);
        let size = parseFloat(getComputedStyle(el).fontSize);
        while (el.getBoundingClientRect().height > lh() * lines + 2 && size > 24) el.style.fontSize = `${--size}px`;
      };
      const ar = document.querySelector(".ar");
      fit(ar, ar.querySelectorAll("br").length + 1);
      fit(document.querySelector(".en"), 1);
    });
    // Fail loudly if a line wraps or overflows (the label and footer must stay on one line).
    const bad = await p.evaluate(() => [...document.querySelectorAll(".label,.foot,.price")].filter((e) => (e.classList.contains("price") && (e.getBoundingClientRect().left < 40 || e.getBoundingClientRect().right > innerWidth - 40)) || e.scrollWidth > e.clientWidth + 1 || [...e.children].some((c) => c.getClientRects().length > 1 || c.offsetHeight > 90)).map((e) => e.className));
    if (bad.length) console.log("OVERFLOW", a.id, suffix, bad);
    const boxes = await p.evaluate(() => [...document.querySelectorAll(".photos > div")].map((d) => { const r = d.getBoundingClientRect(); return { w: r.width, h: r.height, src: d.dataset.src, pos: d.dataset.pos, size: d.dataset.size }; }));
    const jobs = boxes.map((x, i) => ({ src: x.src, out: path.join(PREP, `${a.id}-${suffix}-${i}.jpg`), box: crop(x.src, x.pos, x.size, x), size: [Math.round(x.w * SCALE), Math.round(x.h * SCALE)] }));
    const jf = path.join(PREP, "jobs.json");
    fs.writeFileSync(jf, JSON.stringify(jobs));
    console.log(execFileSync("python3", ["-I", path.join(HERE, "prep-photos.py"), jf]).toString().trim());
    fs.writeFileSync(f, html(a, w, h, story, jobs.map((j) => j.out)));
    const sizes = await p.evaluate(() => [".ar", ".en"].map((q) => document.querySelector(q).style.fontSize));
    await p.goto("file://" + f);
    await p.waitForTimeout(500);
    await p.evaluate((z) => [".ar", ".en"].forEach((q, i) => { if (z[i]) document.querySelector(q).style.fontSize = z[i]; }), sizes);
    await p.screenshot({ path: path.join(dir, `${a.id}-${suffix}.jpg`), type: "jpeg", quality: 95 });
    fs.unlinkSync(f);
    await p.close();
  }
  console.log("done", a.id);
}
await b.close();
fs.rmSync(PREP, { recursive: true, force: true });
