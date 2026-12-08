-- URGENT: every key (SENZ007 too) sees ONLY the screens that run with that key.
-- The all-screens view now lives on /admin, behind the owner's Discord login.
-- Run in Supabase -> SQL Editor. Takes effect immediately, no redeploy needed.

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
         where f.license_key = v_key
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

