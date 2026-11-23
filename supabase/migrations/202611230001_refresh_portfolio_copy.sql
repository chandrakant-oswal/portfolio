-- Refresh the portfolio's starter copy without deleting any CMS records or media.
-- Replaced placeholder records are kept in the admin dashboard as unpublished entries.

insert into public.content_items (section, title, subtitle, body, data, sort_order, is_published)
values
  (
    'projects',
    'Cosmos',
    'Automates cross-platform content publishing, replacing repetitive reposting with one organized workflow.',
    'Built with FastAPI for request orchestration and Supabase for managed persistence, Cosmos centralizes publishing logic behind a maintainable API and provides a foundation for multi-platform integrations.',
    '{"technologies":["FastAPI","Supabase"],"tone":"cosmos"}'::jsonb,
    0,
    true
  ),
  (
    'projects',
    'Telegram AI Assistant',
    'Brings an AI assistant into Telegram, turning natural-language prompts into useful answers and concise summaries.',
    'Python coordinates the bot workflow, Telegram Bot API handles message exchange, and OpenAI API generates responses. The familiar chat interface brings message handling and AI-powered processing together in one conversational flow.',
    '{"technologies":["Python","Telegram Bot API","OpenAI API"],"tone":"telegram"}'::jsonb,
    1,
    true
  ),
  (
    'projects',
    'Maivisto',
    'A puzzle game shaped around clear rules, readable feedback, and satisfying moment-to-moment decisions.',
    'Maivisto focuses on the player experience: each interaction should be understandable, each challenge should reward thought, and feedback should make progress clear. Its self-contained puzzles keep the board readable and progression deliberate.',
    '{"technologies":[],"tone":"maivisto"}'::jsonb,
    2,
    true
  )
on conflict (section, title) do update
set subtitle = excluded.subtitle,
    body = excluded.body,
    data = coalesce(content_items.data, '{}'::jsonb) || excluded.data,
    sort_order = excluded.sort_order,
    is_published = true;

update public.content_items
set title = 'Python'
where section = 'skills' and lower(title) = 'python';

update public.content_items
set is_published = false
where section = 'skills' and lower(title) in ('skill', 'java', 'bash');

insert into public.content_items (section, title, subtitle, body, data, sort_order, is_published)
values
  ('skills', 'Python', 'Automation, scripting, and reliable backend workflows.', 'Use Python to automate repetitive work, integrate APIs, and build maintainable services with clear error handling.', '{"category":"languages"}'::jsonb, 0, true),
  ('skills', 'JavaScript', 'Interactive interfaces and practical browser-side tooling.', 'Use JavaScript to build responsive web interactions and connect frontends to backend services.', '{"category":"languages"}'::jsonb, 1, true),
  ('skills', 'FastAPI', 'Typed, high-performance APIs for Python services.', 'Design clear HTTP endpoints and service boundaries with validation, async support, and maintainable Python patterns.', '{"category":"backend"}'::jsonb, 2, true),
  ('skills', 'Supabase', 'Managed Postgres, authentication, and object storage.', 'Use Supabase to support data-driven applications with PostgreSQL, secure access patterns, and managed media storage.', '{"category":"backend"}'::jsonb, 3, true),
  ('skills', 'REST APIs', 'Resource-oriented contracts that connect services and clients.', 'Build predictable HTTP interfaces with clear request and response shapes, useful status codes, and versionable contracts.', '{"category":"backend"}'::jsonb, 4, true),
  ('skills', 'OpenAI API', 'Integrate language models into task-focused workflows.', 'Connect model capabilities to practical applications with explicit inputs, useful outputs, and workflow-aware handling.', '{"category":"tools"}'::jsonb, 5, true),
  ('skills', 'Telegram Bot API', 'Build chat-native interfaces for automated assistants.', 'Handle incoming messages and deliver useful responses through Telegram as an accessible interface for automation and AI workflows.', '{"category":"tools"}'::jsonb, 6, true),
  ('skills', 'Git', 'Version control for deliberate, reviewable software changes.', 'Track project history, work safely across changes, and keep implementation progress easy to inspect and maintain.', '{"category":"tools"}'::jsonb, 7, true),
  ('skills', 'Linux', 'Command-line environments for automation and service operations.', 'Use shell-based workflows to run tools, manage files, and support development and deployment tasks.', '{"category":"tools"}'::jsonb, 8, true)
on conflict (section, title) do update
set subtitle = excluded.subtitle,
    body = excluded.body,
    data = coalesce(content_items.data, '{}'::jsonb) || excluded.data,
    sort_order = excluded.sort_order,
    is_published = true;

update public.content_items
set is_published = false
where section = 'experience'
  and lower(title) in ('unemployed', 'overthinker', 'sabko galat fehmi dena', 'free ka khana');

insert into public.content_items (section, title, subtitle, body, data, sort_order, is_published)
values (
  'experience',
  'Independent Builder',
  'Independent Projects',
  'Build practical software around automation, backend APIs, and applied AI. Take ideas from problem framing through implementation, iteration, and documentation, with an emphasis on maintainable solutions.',
  '{"duration":"Ongoing","highlights":["Design and build portfolio projects around automation, backend APIs, and applied AI.","Take ideas from problem framing through implementation, iteration, and documentation."]}'::jsonb,
  0,
  true
)
on conflict (section, title) do update
set subtitle = excluded.subtitle,
    body = excluded.body,
    data = coalesce(content_items.data, '{}'::jsonb) || excluded.data,
    sort_order = excluded.sort_order,
    is_published = true;

update public.content_items
set is_published = false
where section = 'education' and lower(title) in ('result', 'budhu');

insert into public.content_items (section, title, subtitle, body, data, sort_order, is_published)
values (
  'education',
  'Independent Technical Learning',
  'Software engineering foundations',
  'A self-directed learning path focused on Python, backend engineering, API design, data persistence, and applied AI. Concepts are reinforced through implementation and iteration on working projects.',
  '{"focus_areas":["Python","Backend engineering","API design","Data persistence","Applied AI"]}'::jsonb,
  0,
  true
)
on conflict (section, title) do update
set subtitle = excluded.subtitle,
    body = excluded.body,
    data = coalesce(content_items.data, '{}'::jsonb) || excluded.data,
    sort_order = excluded.sort_order,
    is_published = true;

update public.content_items
set is_published = false
where section = 'achievements' and lower(title) in ('certificate', 'rona dhona');

insert into public.content_items (section, title, subtitle, body, data, sort_order, is_published)
values (
  'achievements',
  'Applied Engineering',
  'Selected portfolio work',
  'Built practical projects spanning workflow automation, API-backed services, Telegram-based AI, and interactive puzzle design. This entry highlights applied project work rather than an unverified award or certification.',
  '{"scope":"Project portfolio"}'::jsonb,
  0,
  true
)
on conflict (section, title) do update
set subtitle = excluded.subtitle,
    body = excluded.body,
    data = coalesce(content_items.data, '{}'::jsonb) || excluded.data,
    sort_order = excluded.sort_order,
    is_published = true;

update public.content_items
set is_published = false
where section = 'blog' and lower(title) in ('tech', 'kya hi bolu');

insert into public.content_items (section, title, subtitle, body, data, sort_order, is_published)
values (
  'blog',
  'Engineering Notes',
  'Practical software, clearly explained',
  'An editorial space for concise notes on Python automation, backend architecture, and practical AI. Planned pieces will focus on implementation trade-offs, maintainability, and lessons from project work.',
  '{"status":"Editorial roadmap"}'::jsonb,
  0,
  true
)
on conflict (section, title) do update
set subtitle = excluded.subtitle,
    body = excluded.body,
    data = coalesce(content_items.data, '{}'::jsonb) || excluded.data,
    sort_order = excluded.sort_order,
    is_published = true;
