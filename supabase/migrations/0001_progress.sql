create table if not exists public.progress (
  user_id uuid references auth.users on delete cascade not null,
  course text not null check (length(course) > 0),
  chapter text not null check (length(chapter) > 0),
  completed boolean not null default false,
  completed_exercises jsonb not null default '[]'::jsonb
    check (jsonb_typeof(completed_exercises) = 'array'),
  completed_at timestamptz default now(),
  primary key (user_id, course, chapter)
);

create table if not exists public.saved_code (
  user_id uuid references auth.users on delete cascade not null,
  exercise_id text not null check (length(exercise_id) > 0),
  code text not null check (octet_length(code) <= 10240),
  updated_at timestamptz not null default now(),
  primary key (user_id, exercise_id)
);

create table if not exists public.last_position (
  user_id uuid primary key references auth.users on delete cascade,
  course text not null check (length(course) > 0),
  chapter text not null check (length(chapter) > 0),
  updated_at timestamptz not null default now()
);

alter table public.progress enable row level security;
alter table public.saved_code enable row level security;
alter table public.last_position enable row level security;

drop policy if exists "Users can manage own progress" on public.progress;
create policy "Users can manage own progress" on public.progress
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users can manage own saved code" on public.saved_code;
create policy "Users can manage own saved code" on public.saved_code
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users can manage own last position" on public.last_position;
create policy "Users can manage own last position" on public.last_position
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
