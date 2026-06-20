-- AdvaitEdu Database Schema
-- Run this in your Supabase SQL editor

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- ─────────────────────────────────────────
-- Users (extends Supabase auth.users)
-- ─────────────────────────────────────────
create table public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  avatar_url  text,
  total_xp    integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Users can view their own profile"
  on public.profiles for select using (auth.uid() = id);

create policy "Users can update their own profile"
  on public.profiles for update using (auth.uid() = id);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, new.raw_user_meta_data->>'full_name');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ─────────────────────────────────────────
-- Courses & Lessons (static seed data)
-- ─────────────────────────────────────────
create table public.courses (
  id          uuid primary key default uuid_generate_v4(),
  slug        text unique not null,
  title       text not null,
  description text,
  cover_url   text,
  order_index integer not null default 0,
  created_at  timestamptz not null default now()
);

create table public.lessons (
  id          uuid primary key default uuid_generate_v4(),
  course_id   uuid not null references public.courses(id) on delete cascade,
  slug        text not null,
  title       text not null,
  content     jsonb not null default '{}',  -- MDX/structured content blocks
  xp_reward   integer not null default 10,
  order_index integer not null default 0,
  created_at  timestamptz not null default now(),
  unique (course_id, slug)
);

-- ─────────────────────────────────────────
-- Course Progress
-- ─────────────────────────────────────────
create table public.course_progress (
  id             uuid primary key default uuid_generate_v4(),
  user_id        uuid not null references public.profiles(id) on delete cascade,
  course_id      uuid not null references public.courses(id) on delete cascade,
  lesson_id      uuid not null references public.lessons(id) on delete cascade,
  completed      boolean not null default false,
  completed_at   timestamptz,
  created_at     timestamptz not null default now(),
  unique (user_id, lesson_id)
);

alter table public.course_progress enable row level security;

create policy "Users manage their own progress"
  on public.course_progress for all using (auth.uid() = user_id);

-- ─────────────────────────────────────────
-- XP Events
-- ─────────────────────────────────────────
create table public.xp_events (
  id          uuid primary key default uuid_generate_v4(),
  user_id     uuid not null references public.profiles(id) on delete cascade,
  source      text not null,             -- e.g. 'lesson_complete', 'quiz_perfect'
  source_id   uuid,                      -- optional FK to the triggering entity
  xp_amount   integer not null,
  created_at  timestamptz not null default now()
);

alter table public.xp_events enable row level security;

create policy "Users view their own XP events"
  on public.xp_events for select using (auth.uid() = user_id);

create policy "Service role inserts XP events"
  on public.xp_events for insert with check (auth.uid() = user_id);

-- Sync XP events → profiles.total_xp
create or replace function public.sync_total_xp()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  update public.profiles
  set total_xp = total_xp + new.xp_amount,
      updated_at = now()
  where id = new.user_id;
  return new;
end;
$$;

create trigger on_xp_event_inserted
  after insert on public.xp_events
  for each row execute procedure public.sync_total_xp();

-- ─────────────────────────────────────────
-- Certificates
-- ─────────────────────────────────────────
create table public.certificates (
  id           uuid primary key default uuid_generate_v4(),
  user_id      uuid not null references public.profiles(id) on delete cascade,
  course_id    uuid not null references public.courses(id) on delete cascade,
  issued_at    timestamptz not null default now(),
  cert_url     text,
  unique (user_id, course_id)
);

alter table public.certificates enable row level security;

create policy "Users view their own certificates"
  on public.certificates for select using (auth.uid() = user_id);

-- ─────────────────────────────────────────
-- Seed: 5 Excel course modules
-- ─────────────────────────────────────────
insert into public.courses (slug, title, description, order_index) values
  ('excel-fundamentals',  'Excel Fundamentals',     'Get comfortable with the Excel interface, cells, rows, columns, and basic navigation.',                       1),
  ('formulas-functions',  'Formulas & Functions',   'Write your first formulas and master essential functions like SUM, AVERAGE, IF, and VLOOKUP.',               2),
  ('data-formatting',     'Data Formatting',        'Present data clearly using number formats, conditional formatting, tables, and styles.',                      3),
  ('charts-visualization','Charts & Visualization', 'Turn raw data into compelling bar, line, and pie charts with titles, legends, and custom colours.',           4),
  ('data-analysis',       'Data Analysis',          'Slice and dice data with sorting, filtering, named ranges, and powerful PivotTables.',                        5);

-- Module 1 — Excel Fundamentals
insert into public.lessons (course_id, slug, title, xp_reward, order_index)
select c.id, l.slug, l.title, l.xp, l.ord
from public.courses c
cross join (values
  ('workbook-and-sheets', 'Workbooks & Worksheets',    10, 1),
  ('cells-rows-columns',  'Cells, Rows & Columns',     10, 2),
  ('entering-data',       'Entering & Editing Data',   10, 3),
  ('navigation-shortcuts','Navigation Shortcuts',       15, 4),
  ('saving-and-formats',  'Saving & File Formats',     10, 5)
) as l(slug, title, xp, ord)
where c.slug = 'excel-fundamentals';

-- Module 2 — Formulas & Functions
insert into public.lessons (course_id, slug, title, xp_reward, order_index)
select c.id, l.slug, l.title, l.xp, l.ord
from public.courses c
cross join (values
  ('formula-basics',      'Formula Basics',            10, 1),
  ('sum-and-average',     'SUM & AVERAGE',             15, 2),
  ('if-function',         'IF Function',               15, 3),
  ('vlookup-intro',       'VLOOKUP',                   20, 4),
  ('absolute-references', 'Absolute References ($)',   15, 5)
) as l(slug, title, xp, ord)
where c.slug = 'formulas-functions';

-- Module 3 — Data Formatting
insert into public.lessons (course_id, slug, title, xp_reward, order_index)
select c.id, l.slug, l.title, l.xp, l.ord
from public.courses c
cross join (values
  ('number-formats',      'Number Formats',            10, 1),
  ('cell-styles',         'Cell Styles & Themes',      10, 2),
  ('conditional-fmt',     'Conditional Formatting',    20, 3),
  ('excel-tables',        'Excel Tables',              15, 4),
  ('print-layout',        'Page Layout & Printing',    10, 5)
) as l(slug, title, xp, ord)
where c.slug = 'data-formatting';

-- Module 4 — Charts & Visualization
insert into public.lessons (course_id, slug, title, xp_reward, order_index)
select c.id, l.slug, l.title, l.xp, l.ord
from public.courses c
cross join (values
  ('chart-types',         'Choosing the Right Chart',  10, 1),
  ('bar-charts',          'Bar & Column Charts',       15, 2),
  ('line-charts',         'Line Charts',               15, 3),
  ('pie-charts',          'Pie & Doughnut Charts',     15, 4),
  ('chart-customization', 'Customising Charts',        20, 5)
) as l(slug, title, xp, ord)
where c.slug = 'charts-visualization';

-- Module 5 — Data Analysis
insert into public.lessons (course_id, slug, title, xp_reward, order_index)
select c.id, l.slug, l.title, l.xp, l.ord
from public.courses c
cross join (values
  ('sort-and-filter',     'Sorting & Filtering',       10, 1),
  ('named-ranges',        'Named Ranges',              15, 2),
  ('remove-duplicates',   'Remove Duplicates',         10, 3),
  ('pivot-table-basics',  'PivotTable Basics',         25, 4),
  ('pivot-charts',        'PivotCharts',               25, 5)
) as l(slug, title, xp, ord)
where c.slug = 'data-analysis';
