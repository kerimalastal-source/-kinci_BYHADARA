# كاتب المدونة (weekly blog writer)

Three times a week (Monday, Wednesday and Friday; twice a week until 2026-11-13) a scheduled Claude session writes **one new blog article in the site's 6
languages** (en, ar, fa, fr, ru, de) with a cover photo, and saves it as a draft **on the
owner's review page** on claude.ai (`REVIEW_URL` in `scripts/blog/config.json`):
`drafts.json` + `articles/<slug>.json` + `covers/<slug>.jpg` are published with the page.
The weekly session **cannot push to the repository** (routines have read-only access), so
it never commits. **Nothing goes live** until the owner approves; then the HADARA session
adds the article to the site (see "After approval").

## Steps for the weekly session

Work from the repository root (clone kerimalastal-source/-kinci_BYHADARA if needed).

1. `git fetch origin main claude/stoic-cray-v5g7gv` and
   `git checkout -B blog-work origin/claude/stoic-cray-v5g7gv` (or `origin/main` if that
   branch is gone). This checkout is only for reading; do not commit or push.
2. Read the page: Artifact `action: "read"`, `url` = REVIEW_URL, then
   `path: "drafts.json"` (saved locally; if it does not exist, there are no drafts).
   Run `node scripts/blog/build-review.mjs <that drafts.json>` → `pending` (new articles only;
   expansions of published articles are listed under `updates` and do not count).
   If there are **4 or more** pending drafts, write nothing: end with
   "٤ مقالات بانتظار موافقتك — لن أكتب مقالاً جديداً قبل مراجعتها."
3. Topic: the first entry of `scripts/blog/topics.json` whose `slug` is neither in
   `src/data/blog.ts` nor in `pending`. If none is left, write nothing and end with
   "انتهت قائمة مواضيع المدونة — اطلب من Claude قائمة جديدة."
4. Research **from the site's own data**: `src/data/projects.ts`, and in
   `src/i18n/en.json` / `ar.json`: `projectsData.*` (highlights, nearby, floorPlan,
   verified), `citizenship.*`, `videoTour.*`, `faq.*`, `blogData.*`. Read 2 existing
   articles in `blogData` to match the tone.
5. Write `scripts/blog/out/<slug>.json` (shape in `add-article.py`):
   - `en`, `ar`, `fa`, `fr`, `ru`, `de`, each `{category, title, excerpt, body[]}`
     (German added 2026-11-20: formal "Sie", German number style "400.000 US-Dollar",
     „…“ quotes, Turkish terms kept as in English).
   - **600–900 English words**; `body` = 7–12 entries; 2–4 of them are subheadings
     written as `"## Subheading"` (never the first entry). Every language has exactly the
     same entries in the same order (a real translation, natural in each language:
     Arabic = formal MSA, Persian = formal Persian, German = formal German with "Sie").
   - `category`: reuse an existing category and its translations when one fits
     (see the other articles' `category` in each dictionary).
   - `title` ≤ 60 characters **in every language**, and it **starts with the term people
     type into Google in that language** (owner's rule, 2026-10-20, from Search Console:
     term-first articles reach Google's first page, long generic titles get no clicks).
     E.g. ru «Площадь брутто и нетто в Турции: что это и что значит 2+1», not «Брутто и
     нетто: площадь и значение 2+1 в турецких объявлениях». A Turkish term (Kat İrtifakı,
     DASK, Emlak Vergisi, Yapı Denetim, İskan) stays in Latin letters at the start of
     every language's title, followed by that language's own words for it.
   - `excerpt` one sentence, ≤ 155 characters (it is also the Google description): it
     repeats the term and says what the reader will learn.
   - Prefer specific questions over broad ones: Google already shows our term and district
     articles near the top, while broad titles ("investing in Turkey") rank on page 6–10.
   - End with a short paragraph inviting the reader to contact HADARA or book a private
     video tour (plain text, no links, no HTML, no emoji).
   - `cover.photo`: the topic's `photo` (or a better one from `public/images/projects/`),
     `cover.focus` 0–1 = which part of the height to keep (0 top, 0.5 middle, 1 bottom).
   - `projects`: 3 project slugs from `src/data/projects.ts` that fit the topic (not
     `soldOut`), shown as "Projects you may like" under the article — e.g. villas for a
     villa topic, projects in the district of a district guide, ready homes vs. new launches.
   - `district` (district guides only, owner's rule 2026-11-12): the district name exactly
     as in `src/data/projects.ts` (e.g. `"Başakşehir"`). The box under the article then
     shows **all** our available projects in that district ("Our Projects in Başakşehir");
     when there are fewer than 3, `projects` fills it up with projects in nearby districts
     ("… and Around"), so list the nearest ones there.
   - `summary` (every language, owner's approval 2026-12-09, GEO audit phase 2): 3 points
     (2–4 allowed), each **one complete sentence of at most 170 characters** that directly
     answers what a reader searching this topic wants to know, so it can be quoted on its own
     (by Google or an AI assistant). Only facts from the article itself, numbers written exactly
     as in that language's article; same points in the same order in every language; not a
     teaser and not a copy of the title. Shown first, in an "In brief" box, before the article.
   - `sources` (owner's approval 2026-12-09, GEO audit: articles must show where their rules
     come from): **required** when the article states a law, fee, tax, permit, deadline or
     procedure; optional otherwise. 1–6 items `{"title": "...", "url": "https://….gov.tr/…"}`:
     only official government pages (mevzuat.gov.tr, resmigazete.gov.tr, gib.gov.tr,
     tkgm.gov.tr, goc.gov.tr…), the same texts the site already relies on (start with the
     `sources` of the matching item in `src/data/laws.ts`). The title is the text's own
     official name in Turkish (e.g. "Tapu Kanunu (2644)"). Each source must really say what
     the article says; never add a source you have not read. They are shown under the
     article as "Official sources" and in its page data, so the body itself still has no links.
6. `python3 scripts/blog/add-article.py scripts/blog/out/<slug>.json --draft` must print
   `draft ok` (fix and re-run otherwise). Look at `scripts/blog/out/<slug>.jpg` once.
7. `node scripts/blog/build-review.mjs <drafts.json from step 2> --add scripts/blog/out/<slug>.json`
   → publish with the Artifact tool: `url` = REVIEW_URL, `file_path` and `files` exactly as
   printed. Never create a new artifact.

## After approval (HADARA session only)

Owner says "انشر المقال …": Artifact read `path: "articles/<slug>.json"` from REVIEW_URL →
`python3 scripts/blog/add-article.py <that file>` on the working branch → `npm run build`
+ visual check (AR/EN, phone/desktop) → commit → then read `drafts.json` and republish the
page with `node scripts/blog/build-review.mjs <drafts.json>` (published drafts drop off).
The article goes live with the next "انشر" to `main`.

## Expanding a published article (HADARA session)

The ten original articles were short; their longer versions keep the same slug and cover.
Write `scripts/blog/out/expand/<slug>.json` (same shape, no `cover`), check it with
`python3 scripts/blog/add-article.py <file> --replace --draft` (copies the current cover next to
it), and add it to the review page with `build-review.mjs <drafts.json> --add <file>` (shown as
"توسيع مقال منشور"). After approval: `add-article.py <file> --replace` replaces `blogData.<slug>`
in the six dictionaries; the draft leaves the page once the site's text matches it.

## Why we write (the owner's standing rule, 2026-11-25)

The owner: articles are written **to help people with what they actually search for**, never
"an article for the sake of writing". They bring free visitors from Google (no ads), and every
article ends with our projects (the district's projects on district guides), so readers move on
to project pages. Therefore:

- **Pick topics people search for**: first the owner's Search Console export (the
  "Performance on Search" queries he sends from time to time), then the questions buyers really
  ask about property in Turkey: **laws, conditions, fees as published on the site, procedures,
  official news, and districts**. Laws and official changes come first when they exist
  (only from the site's own `src/data/laws.ts` and its official sources; no news sites).
- **Skip a topic** that does not answer a real question, repeats or competes with a published
  article, or has nothing a reader can act on. If the list has no good topic left, write
  nothing and say the list needs refreshing from Search Console.
- **Every article ends in the right projects**: a district guide carries `"district"`, any other
  article picks 1–3 `"projects"` that truly relate to the topic.
- **Links must work**: the slug is short, lowercase English with hyphens and never changes once
  published; `projects` and `district` must exist in `src/data/projects.ts` (`add-article.py`
  checks them); the publishing session opens the new page in all six languages before it
  reports success.

## Content rules (from the owner — do not break)

- **Never invent facts.** Numbers, sizes, distances, dates, prices and legal values
  only from the site's data. General, well-established knowledge is fine (what a title
  deed is, what 2+1 means) but **no figures that are not on the site** (no fees,
  percentages, yields, prices, deadlines, population numbers).
- Legal topics (citizenship, residence, tax): use the site's values and add
  "the conditions are per current law and may change" (in each language).
- HADARA is "your real estate partner in Istanbul": never "we build / we develop /
  developer". A project's own developer (e.g. Lotus Yapı) may be named as such.
- No sold-out projects (`soldOut: true`) as recommendations.
- No remote-purchase promises: the video tour helps choose; buying happens on a visit.
- No HTML, no links, no emoji inside the article text (official sources go in `sources`).
- Never commit, push, deploy or change the site from the weekly session.

## Drafts written before German (2026-11-20)

`add-article.py` now needs all six languages. A draft on the review page that has no `de`
(written before 2026-11-20) is not rejected by hand: the publishing session translates it into
German first (same entries in the same order, title <= 60 characters starting with the German
search term), adds `"de"` to the JSON, and then runs `add-article.py` as usual.
