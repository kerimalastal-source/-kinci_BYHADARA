-- 0047: who is on the other side of a customer record: a customer, a marketer / broker, or a
-- marketing company. Owner's request 2026-12-12: marketing firms and marketers write to us
-- too (WhatsApp, forms), and the system must tell them apart from buyers.
-- Run once in the Supabase SQL Editor of "kerimalastal-source's Project"
-- (khibypqmvnxuetmvjcnn), after 0010 (crm_leads). Adds one column; nothing else changes.
--
-- crm_leads.party: 'customer' (default), 'marketer' (a person who markets or brokers
-- property) or 'agency' (a marketing company, agency or property portal). The admin pages
-- keep marketers and agencies out of the sales pipeline and show them under their own tab in
-- the inquiries inbox; the team sets the value on the customer's record. Admins already have
-- full access to crm_leads (0010), so no new grant is needed.

do $$
begin
  if to_regclass('public.crm_leads') is null then
    raise exception 'Run 0010_sales_pipeline.sql first, in the HADARA Real Estate project.';
  end if;
end $$;

alter table public.crm_leads add column if not exists party text not null default 'customer';

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'crm_leads_party_check') then
    alter table public.crm_leads add constraint crm_leads_party_check check (party in ('customer', 'marketer', 'agency'));
  end if;
end $$;
