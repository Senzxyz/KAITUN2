-- Bag + pets per screen (sent by the script every 5 minutes when they change).
-- Run once in Supabase -> SQL Editor. Safe to run again.
alter table public.farm_accounts add column if not exists bag jsonb;
alter table public.farm_accounts add column if not exists pets jsonb;
