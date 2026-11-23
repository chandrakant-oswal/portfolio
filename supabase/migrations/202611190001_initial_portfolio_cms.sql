create extension if not exists pgcrypto;

create table if not exists public.content_items (
  id uuid primary key default gen_random_uuid(),
  section text not null check (section in ('skills','projects','experience','education','achievements','blog','testimonials')),
  title text not null,
  subtitle text,
  body text,
  data jsonb not null default '{}'::jsonb,
  sort_order integer not null default 0,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists content_items_section_title_uidx on public.content_items(section, title);

create index if not exists content_items_public_order_idx
  on public.content_items(section, is_published, sort_order);

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end;
$$;

drop trigger if exists content_items_updated_at on public.content_items;
create trigger content_items_updated_at before update on public.content_items
for each row execute function public.set_updated_at();

alter table public.content_items enable row level security;
-- No anon/authenticated table policies: all reads and writes go through the FastAPI service role.
-- Keep SUPABASE_SERVICE_ROLE_KEY exclusively on the API server.


-- Initial verified project entries. Edit or unpublish these from the admin dashboard.
insert into public.content_items (section, title, subtitle, data, sort_order, is_published)
values
  ('projects', 'Cosmos', 'A multi-platform content reposting and automation tool.', '{"technologies":["FastAPI","Supabase"],"tone":"cosmos"}'::jsonb, 0, true),
  ('projects', 'Telegram AI Assistant', 'A Telegram-based AI assistant for conversational help and context-aware workflows.', '{"technologies":["Python","Telegram Bot API","OpenAI"],"tone":"telegram"}'::jsonb, 1, true),
  ('projects', 'Maivisto', 'A puzzle game focused on thoughtful mechanics and a clean player experience.', '{"technologies":[],"tone":"maivisto"}'::jsonb, 2, true)
on conflict do nothing;
