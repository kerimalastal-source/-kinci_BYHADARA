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
