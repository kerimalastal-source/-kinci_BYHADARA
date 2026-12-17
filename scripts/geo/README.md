# GEO measurement (phase 4)

Owner's request 2026-12-10. Once a month we measure how much AI assistants (ChatGPT, Perplexity,
Gemini, Copilot, Claude) send us and whether we show up for the questions buyers ask.

1. `ai-visits.sql`: real visits from AI assistants per month, and how many contacted us.
2. `questions.json`: the same 20 questions every month. Search each one (WebSearch, standard) and
   note whether a hadararealestate.com page is in the results, which page, and which competitors
   are. A web search is only a proxy for what an assistant answers (ChatGPT searches Bing), so
   compare month to month, not as an absolute score.
3. Write a short Arabic summary for the owner (visits, contacts, how many of the 20 questions show us,
   new wins and losses) into `ops_reports` so it reaches Telegram, and tell the owner.

Baseline (2026-12-10): November 50 real visits from ChatGPT, 6 contacted. December 1–10: 8 from
ChatGPT (1 contacted) and 1 from Perplexity. Most landed on project pages (CasaBlu Vadi, Vadi
Panorama, Lotus Yaşam, the projects list, Alya City).

Search baseline (2026-12-10, WebSearch standard, US-based): **0/20** questions show a
hadararealestate.com page. The same competitors lead most answers: propertyturkey.com (top 3 in
12/20), deal-tr.com (9), emlakplatform.com.tr (6), immigrantinvest.com (5), istanbul.com (3).

Do not change the questions; add new ones at the end only, so older months stay comparable.

Google AI features baseline (Search Console → Performance → Search appearance «Generative AI
features», file the owner sent 2026-12-13, data to 2026-12-10): last 3 months **7 clicks, 548
impressions** (first impression 10/10). Last 28 days 6 clicks / 421 impressions vs 1 / 119 the 28
days before; ~25/day in December, about 10% of all search impressions. 82% of impressions are blog
articles (district guides and Turkish property terms lead: Zeytinburnu ar 40, Bakırköy/Ataköy ru 34,
Emlak Konut vs TOKİ en 24, aidat en 18), projects 10%. Clicks: Fişekhane, Kat İrtifakı (ru), Lotus
Yaşam, Emlak Konut projects (ar, fa), Kentsel Dönüşüm (ar), Ispartakule guide (fa). Mobile only
(7/369; desktop 0/172). The «In short» summaries went live 2026-12-09, so the next file shows
whether they help. Ask the owner for this file each month with the main Search Console file.

Second AI features reading (file of 2026-12-18, data to 2026-12-15): last 3 months **8 clicks, 648
impressions**; last 28 days 7 / 479 vs 1 / 159. Daily impressions after the «In short» summaries
(9–15 Dec) 12–29, about 22/day, the same as 1–8 Dec (about 22/day): no effect yet, too early (Google
has to recrawl the articles). Pages lead as before (Zeytinburnu ar 49, Bakırköy/Ataköy ru 37,
Fişekhane en 32 with the only page click, Emlak Konut vs TOKİ en 24, aidat en 19). Countries: Türkiye
214, Russia 57; all 8 clicks on mobile (desktop 0/197). Next reading in January.
