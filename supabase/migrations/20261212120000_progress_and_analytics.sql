-- Прогресс ученика в аккаунте (синхронизация между устройствами)
create table if not exists public.user_progress (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null,
  xp integer not null default 0,
  updated_at timestamptz not null default now()
);
alter table public.user_progress enable row level security;
drop policy if exists "Learners manage their own progress" on public.user_progress;
create policy "Learners manage their own progress"
  on public.user_progress for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
revoke all on public.user_progress from anon;
grant select, insert, update, delete on public.user_progress to authenticated;

-- Простая аналитика беты: только запись, читать может лишь владелец через панель Supabase
create table if not exists public.page_views (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  visitor text not null check (char_length(visitor) between 8 and 64),
  path text not null check (char_length(path) <= 120),
  signed_in boolean not null default false
);
alter table public.page_views enable row level security;
drop policy if exists "Anyone can record a page view" on public.page_views;
create policy "Anyone can record a page view"
  on public.page_views for insert to anon, authenticated with check (true);
revoke all on public.page_views from anon, authenticated;
grant insert on public.page_views to anon, authenticated;

create or replace view public.beta_daily_stats with (security_invoker = true) as
  select date_trunc('day', at at time zone 'Asia/Almaty')::date as day,
         count(distinct visitor) as visitors,
         count(*) as page_views,
         count(distinct visitor) filter (where signed_in) as signed_in_visitors
  from public.page_views group by 1 order by 1 desc;
revoke all on public.beta_daily_stats from anon, authenticated;
