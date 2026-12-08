-- Push config ให้ทุกจอในคีย์เดียวกัน: สร้างตารางที่ระบบ Push ใช้ (ถ้ายังไม่มีในโปรเจกต์ใหม่)
-- รันใน Supabase -> SQL Editor ครั้งเดียว รันซ้ำได้ไม่พัง

create table if not exists public.shared_configs (
    code text primary key,
    license_key text,
    data jsonb not null,
    created_at timestamptz not null default now()
);

create table if not exists public.license_configs (
    license_key text primary key references public.license_keys(key_code) on delete cascade,
    data jsonb not null,
    rev bigint not null default 0,
    updated_at timestamptz not null default now()
);

alter table public.shared_configs enable row level security;
alter table public.license_configs enable row level security;
grant all privileges on table public.shared_configs to postgres, service_role;
grant all privileges on table public.license_configs to postgres, service_role;
