-- GEO phase 4: real visits that arrived from AI assistants, by month and assistant, and their first pages.
-- Run with Supabase execute_sql (project khibypqmvnxuetmvjcnn). Automated visits are left out (visit_verdicts).
with v as (select * from public.visit_verdicts(now() - interval '120 days')),
first as (
  select distinct on (e.session_id) e.session_id, e.path, e.referrer, e.created_at
  from public.visitor_events e where e.created_at > now() - interval '120 days'
  order by e.session_id, e.created_at),
camp as (select session_id, campaign from public.visitor_campaigns),
src as (
  select f.session_id, f.path, f.created_at,
    case
      when coalesce(c.campaign, '') ~* 'utm_source=(chatgpt|openai)' or f.referrer ~* 'chatgpt|openai' then 'ChatGPT'
      when coalesce(c.campaign, '') ~* 'utm_source=perplexity' or f.referrer ~* 'perplexity' then 'Perplexity'
      when f.referrer ~* 'gemini' then 'Gemini'
      when f.referrer ~* 'copilot' then 'Copilot'
      when f.referrer ~* 'claude\.ai' then 'Claude'
      when coalesce(c.campaign, '') ~* 'utm_source=(deepseek|grok)' or f.referrer ~* 'deepseek|grok' then 'Other AI'
    end as ai
  from first f left join camp c using (session_id))
select to_char(date_trunc('month', s.created_at at time zone 'Europe/Istanbul'), 'YYYY-MM') as month, s.ai,
  count(*) filter (where not v.automated) as real_visits,
  count(*) filter (where v.contacted) as contacted
from src s join v using (session_id)
where s.ai is not null
group by 1, 2 order by 1, 2;
