-- PitchPilot schema (Supabase / PostgreSQL). Run in the Supabase SQL editor.
-- Each opportunity is stored as one JSONB document (research, fits, gates, personas, emails, deck, audit trail, chat)
-- with indexed columns for listing/filtering. Row-level security restricts every row to its owner.

create table if not exists public.opportunities (
  id          text primary key,
  user_id     uuid not null references auth.users(id) on delete cascade,
  name        text not null,
  company     text not null,
  status      text not null,
  mode        text not null check (mode in ('new_prospect','expansion')),
  starred     boolean not null default false,
  data        jsonb not null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists opportunities_user_updated on public.opportunities (user_id, updated_at desc);
create index if not exists opportunities_user_status  on public.opportunities (user_id, status);

create table if not exists public.feedback (
  id              bigserial primary key,
  user_id         uuid not null references auth.users(id) on delete cascade,
  opportunity_id  text not null references public.opportunities(id) on delete cascade,
  product_id      text not null,
  rating          int not null check (rating between 1 and 5),
  comment         text not null default '',
  created_at      timestamptz not null default now()
);

alter table public.opportunities enable row level security;
alter table public.feedback      enable row level security;

drop policy if exists "own opportunities" on public.opportunities;
create policy "own opportunities" on public.opportunities
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own feedback" on public.feedback;
create policy "own feedback" on public.feedback
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
