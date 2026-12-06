-- 0045: admin rights need two-step verification once the account has it (owner 2026-12-06).
-- is_admin() is the one gate for everything the dashboard reads or changes (RLS policies,
-- admin_* functions, /api/booking-admin, /api/telegram-setup, /api/meta-leads, the social
-- button). After this, an admin account with a verified authenticator app is an admin only
-- in a session that passed the code (JWT claim aal = aal2); a stolen password alone gets
-- nothing. An admin without an app keeps working as before, so running this before the
-- owner switches the app on locks nobody out.
-- Replaces is_admin() from 0001 (same signature, still SECURITY DEFINER). ASCII only.
-- Skipped where auth.mfa_factors does not exist (the PGlite test databases).

do $mig$
begin
  if to_regclass('auth.mfa_factors') is null then
    raise notice '0045: auth.mfa_factors not found, is_admin() left unchanged';
    return;
  end if;

  execute $fn$
    create or replace function public.is_admin()
    returns boolean
    language plpgsql
    stable
    security definer
    set search_path = public
    as $body$
    begin
      if not exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin') then
        return false;
      end if;
      if coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2' then
        return true;
      end if;
      return not exists (
        select 1 from auth.mfa_factors f
        where f.user_id = auth.uid() and f.status = 'verified'
      );
    end;
    $body$
  $fn$;
end;
$mig$;
