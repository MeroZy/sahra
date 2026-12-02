-- Sahra (سَهرَة) — Clean Supabase Postgres Schema
-- Run once in your brand-new Supabase project's SQL Editor

create table if not exists public.watched_media (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  type text not null,
  poster text,
  watched_date text,
  rating_p1 int,
  rating_p2 int,
  quote text,
  note text,
  status text default 'watchlist',
  added_by text,
  created_at timestamptz default now()
);

create table if not exists public.bucket_list (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text,
  icon text,
  is_completed boolean default false,
  completed_by text,
  completed_date text,
  added_by text,
  created_at timestamptz default now()
);

create table if not exists public.scratch_cards (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  secret_text text not null,
  category text default 'مفاجأة',
  is_revealed boolean default false,
  added_by text,
  created_at timestamptz default now()
);

create table if not exists public.game_sessions (
  id text primary key,
  state jsonb not null default '{}'::jsonb,
  updated_at timestamptz default now()
);

-- Enable RLS + permissive policy for 2-person private site
do $$
declare
  t text;
begin
  foreach t in array array[
    'watched_media', 'bucket_list', 'scratch_cards', 'game_sessions'
  ]
  loop
    execute format('alter table public.%I enable row level security;', t);
    execute format('drop policy if exists "allow all %I" on public.%I;', t, t);
    execute format('create policy "allow all %I" on public.%I for all using (true) with check (true);', t, t);
  end loop;
end $$;

-- Enable Supabase Realtime on shared tables
do $$
declare
  t text;
begin
  foreach t in array array[
    'watched_media', 'bucket_list', 'scratch_cards', 'game_sessions'
  ]
  loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I;', t);
    end if;
  end loop;
end $$;
