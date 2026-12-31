begin;
create table if not exists public.wessex_worlds (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null unique references auth.users(id) on delete restrict,
 rev bigint not null default 0,
 world jsonb not null
);
alter table public.wessex_worlds enable row level security;
revoke all on public.wessex_worlds from public, anon, authenticated;
grant select,insert,update on public.wessex_worlds to service_role;
commit;
