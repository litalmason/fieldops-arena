-- ============================================================
-- Dispatch Rush · Arena — Supabase setup
-- Run this once in your Supabase project:
--   Supabase Dashboard → SQL Editor → New query → paste → Run
-- ============================================================

-- 1) Leaderboard table
create table if not exists public.scores (
  id          bigint generated always as identity primary key,
  name        text        not null check (char_length(name) between 1 and 24),
  score       integer     not null check (score >= 0 and score <= 100000),
  jobs        integer     not null default 0 check (jobs >= 0 and jobs <= 1000),
  efficiency  integer     not null default 0 check (efficiency between 0 and 100),
  created_at  timestamptz not null default now()
);

create index if not exists scores_score_idx on public.scores (score desc, created_at asc);

-- 2) Row-Level Security: anonymous visitors may READ all scores and
--    INSERT their own — but never UPDATE or DELETE. The CHECK on insert
--    re-validates the payload server-side so a tampered client can't
--    write junk or huge values.
alter table public.scores enable row level security;

drop policy if exists "arena read scores"   on public.scores;
drop policy if exists "arena insert scores"  on public.scores;

create policy "arena read scores"
  on public.scores for select
  to anon
  using (true);

create policy "arena insert scores"
  on public.scores for insert
  to anon
  with check (
    char_length(name) between 1 and 24
    and score between 0 and 100000
    and jobs between 0 and 1000
    and efficiency between 0 and 100
  );

-- 3) Let the Hall of Fame update in real time when a new score lands.
--    (Presence — "who's playing now" — needs no table; it's handled by
--     Supabase Realtime channels in the app.)
do $$ begin
  alter publication supabase_realtime add table public.scores;
exception when duplicate_object then null;
end $$;

-- Done. Copy your Project URL + anon key from
--   Project Settings → API → Project URL / Project API keys (anon public)
-- into config.js.
