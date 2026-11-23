alter table public.content_items
  add column if not exists highlights text[],
  add column if not exists tags text[],
  add column if not exists description text,
  add column if not exists coursework text[],
  add column if not exists excerpt text,
  add column if not exists read_time varchar(40);

update public.content_items
set highlights = case
      when jsonb_typeof(data->'highlights') = 'array'
        then array(select jsonb_array_elements_text(data->'highlights'))
      else highlights
    end,
    tags = case
      when jsonb_typeof(data->'tags') = 'array'
        then array(select jsonb_array_elements_text(data->'tags'))
      else tags
    end,
    coursework = case
      when jsonb_typeof(data->'coursework') = 'array'
        then array(select jsonb_array_elements_text(data->'coursework'))
      when section = 'education' and jsonb_typeof(data->'focus_areas') = 'array'
        then array(select jsonb_array_elements_text(data->'focus_areas'))
      else coursework
    end,
    description = case
      when section in ('education', 'achievements') then coalesce(description, body)
      else description
    end,
    excerpt = case
      when section = 'blog' then coalesce(excerpt, data->>'excerpt', body)
      else excerpt
    end,
    read_time = case
      when section = 'blog' then coalesce(read_time, nullif(data->>'read_time', ''))
      else read_time
    end
where section in ('experience', 'education', 'achievements', 'blog');
