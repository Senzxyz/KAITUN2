-- SENZY dashboard: one license key shows every screen that runs with it.
-- Run once in Supabase -> SQL Editor. Safe to run again.

-- 1) fast lookup of a key's screens, newest first
create index if not exists idx_farm_accounts_license_updated
    on public.farm_accounts (license_key, updated_at desc);

alter table public.farm_accounts add column if not exists gear jsonb;

-- Discord login remembers the user's SENZY key (open the site on any device)
alter table public.user_webhooks add column if not exists license_key text;

-- 2) the website calls this straight from the browser (no Vercel function per refresh).
--    It only answers for a real, active key and never returns other keys' screens.
create or replace function public.dashboard_screens(p_key text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
    v_key     text := upper(trim(coalesce(p_key, '')));
    v_row     public.license_keys%rowtype;
    v_screens jsonb;
begin
    if length(v_key) < 6 then
        return jsonb_build_object('ok', false, 'error', 'invalid_key');
    end if;

    select * into v_row from public.license_keys where key_code = v_key;
    if not found then
        return jsonb_build_object('ok', false, 'error', 'invalid_key');
    end if;
    if not v_row.active then
        return jsonb_build_object('ok', false, 'error', 'disabled');
    end if;

    -- one row per Roblox account (newest), screens seen in the last 3 days
    select coalesce(jsonb_agg(to_jsonb(s) order by s.updated_at desc), '[]'::jsonb)
      into v_screens
      from (
        select distinct on (coalesce(f.user_id::text, f.sync_key))
               f.sync_key, f.username, f.user_id, f.mode, f.sub_mode, f.stage_name,
               f.difficulty, f.level, f.gems, f.gems_per_hour, f.power, f.wave,
               f.status, f.phase, f.has_secret, f.logs, f.updated_at
          from public.farm_accounts f
         where (f.license_key = v_key or v_row.tier = 'admin')   -- admin key sees every screen
           and f.updated_at > now() - interval '3 days'
         order by coalesce(f.user_id::text, f.sync_key), f.updated_at desc
      ) s;

    return jsonb_build_object(
        'ok', true,
        'tier', v_row.tier,
        'max_devices', v_row.max_devices,
        'now', now(),
        'screens', v_screens
    );
end;
$$;

revoke all on function public.dashboard_screens(text) from public;
grant execute on function public.dashboard_screens(text) to anon, authenticated;

-- 3) housekeeping: drop screens nobody has run for 14 days
create or replace function public.cleanup_old_screens()
returns integer
language sql
security definer
set search_path = public
as $$
    with gone as (
        delete from public.farm_accounts
         where updated_at < now() - interval '14 days'
        returning 1
    )
    select count(*)::int from gone;
$$;

revoke all on function public.cleanup_old_screens() from public;

-- Optional: run the cleanup every night (needs the pg_cron extension:
-- Database -> Extensions -> pg_cron -> Enable), then run:
-- select cron.schedule('senzy-cleanup', '15 3 * * *', 'select public.cleanup_old_screens()');
