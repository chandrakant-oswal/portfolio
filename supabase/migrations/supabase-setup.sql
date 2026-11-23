-- Run once in Supabase: Dashboard -> SQL Editor -> New query.
-- Replace every YOUR_ADMIN_EMAIL with the exact email used to sign in.
-- Also turn off "Allow new users to sign up" in Authentication settings.

insert into storage.buckets (id, name, public, file_size_limit)
values ('portfolio-media', 'portfolio-media', true, 10485760)
on conflict (id) do update set public = true, file_size_limit = 10485760;

drop policy if exists "portfolio media public read" on storage.objects;
drop policy if exists "portfolio media admin insert" on storage.objects;
drop policy if exists "portfolio media admin update" on storage.objects;
drop policy if exists "portfolio media admin delete" on storage.objects;

create policy "portfolio media public read" on storage.objects
  for select using (bucket_id = 'portfolio-media');
create policy "portfolio media admin insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'portfolio-media' and (auth.jwt() ->> 'email') = 'chandrakantoswal4@gmail.com');
create policy "portfolio media admin update" on storage.objects
  for update to authenticated
  using (bucket_id = 'portfolio-media' and (auth.jwt() ->> 'email') = 'chandrakantoswal4@gmail.com');
create policy "portfolio media admin delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'portfolio-media' and (auth.jwt() ->> 'email') = 'chandrakantoswal4@gmail.com');

create table if not exists public.site_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.site_settings enable row level security;

drop policy if exists "site settings public read" on public.site_settings;
drop policy if exists "site settings admin write" on public.site_settings;

create policy "site settings public read" on public.site_settings
  for select to anon, authenticated using (true);
create policy "site settings admin write" on public.site_settings
  for all to authenticated
  using ((auth.jwt() ->> 'email') = 'chandrakantoswal4@gmail.com')
  with check ((auth.jwt() ->> 'email') = 'chandrakantoswal4@gmail.com');
