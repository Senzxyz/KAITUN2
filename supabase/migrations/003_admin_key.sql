-- Admin key SENZ007: no screen / PC limit in the script. Run once in Supabase -> SQL Editor. Safe to run again.

insert into public.license_keys (key_code, tier, max_devices, max_hwids, active, hwid_lock, note)
values ('SENZ007', 'admin', -1, -1, true, false, 'Admin key')
on conflict (key_code) do update
    set tier = 'admin', max_devices = -1, max_hwids = -1, active = true, hwid_lock = false;

