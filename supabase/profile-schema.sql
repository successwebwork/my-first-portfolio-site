-- Verdura auth integration TEST: run once in the intended Supabase project.
-- Only the authenticated user may read/create/update their own profile.
-- No subscription, order, billing, payment or privileged fields belong here.
create table if not exists public.verdura_profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '' check (char_length(full_name) <= 120),
  created_at timestamptz not null default now()
);
alter table public.verdura_profiles enable row level security;
revoke all on table public.verdura_profiles from anon, authenticated;
grant select on table public.verdura_profiles to authenticated;
grant insert (id, full_name) on table public.verdura_profiles to authenticated;
grant update (full_name) on table public.verdura_profiles to authenticated;

drop policy if exists "verdura_profile_select_own" on public.verdura_profiles;
create policy "verdura_profile_select_own" on public.verdura_profiles
  for select to authenticated using ((select auth.uid()) = id);
drop policy if exists "verdura_profile_insert_own" on public.verdura_profiles;
create policy "verdura_profile_insert_own" on public.verdura_profiles
  for insert to authenticated with check ((select auth.uid()) = id);
drop policy if exists "verdura_profile_update_own" on public.verdura_profiles;
create policy "verdura_profile_update_own" on public.verdura_profiles
  for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
