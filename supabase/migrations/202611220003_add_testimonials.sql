alter table public.content_items
  drop constraint if exists content_items_section_check;

alter table public.content_items
  add constraint content_items_section_check
  check (section in ('skills','projects','experience','education','achievements','blog','testimonials'));
