create table if not exists public.learning_reminders (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  enabled boolean not null default false,
  reminder_time time not null default '18:00',
  time_zone text not null default 'UTC',
  last_sent_local_date date,
  updated_at timestamptz not null default now()
);

alter table public.learning_reminders enable row level security;

create policy "Learners manage their own reminder settings"
  on public.learning_reminders for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create index if not exists learning_reminders_due_idx
  on public.learning_reminders (enabled, reminder_time)
  where enabled = true;
