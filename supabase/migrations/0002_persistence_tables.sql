-- THEOREM: real persistence for CBT attempt history, bookmarks, and
-- study-notes reading progress. Replaces the in-memory-only
-- CbtHistoryContext / BookmarksContext / NotesProgressContext stores
-- on the client (see chat — those still work locally today, this
-- migration is what lets them survive an app restart / new device).
--
-- Run after 0001_init.sql. Same conventions: owner-only RLS, every
-- policy is drop-then-create so this file is safely re-runnable.

-- 1. CBT attempt history --------------------------------------------
-- One row per submitted CBT session (practice or exam). Mirrors the
-- existing client-side CbtHistoryEntry shape exactly, so the client
-- swap is a straight mapping, not a redesign.
create table if not exists public.cbt_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  mode text not null check (mode in ('practice', 'exam')),
  subject_names text[] not null default '{}',
  question_count integer not null check (question_count >= 0),
  correct_count integer not null check (correct_count >= 0),
  score_percent integer not null check (score_percent between 0 and 100),
  time_used_seconds integer not null check (time_used_seconds >= 0),
  time_limit_seconds integer not null check (time_limit_seconds >= 0),
  completed_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists cbt_attempts_user_completed_idx
  on public.cbt_attempts (user_id, completed_at desc);

alter table public.cbt_attempts enable row level security;

drop policy if exists "Attempts are viewable by owner" on public.cbt_attempts;
create policy "Attempts are viewable by owner"
  on public.cbt_attempts for select
  using (auth.uid() = user_id);

drop policy if exists "Attempts are insertable by owner" on public.cbt_attempts;
create policy "Attempts are insertable by owner"
  on public.cbt_attempts for insert
  with check (auth.uid() = user_id);

-- Matches the existing "clear history" feature in CbtHistoryContext —
-- a user can wipe their own attempt history. No update policy: an
-- attempt is a record of what happened, not something to edit after
-- the fact.
drop policy if exists "Attempts are deletable by owner" on public.cbt_attempts;
create policy "Attempts are deletable by owner"
  on public.cbt_attempts for delete
  using (auth.uid() = user_id);

-- 2. Bookmarks ---------------------------------------------------------
-- question_id is a plain text id (matches the existing PracticeQuestion.id
-- shape, e.g. "nutrition-1") rather than a foreign key, since there is
-- no real `questions` table yet (see chat — that's a separate, bigger
-- piece pending your direction on content authoring). Once a real
-- questions table exists, this column can become a proper FK without
-- changing the table's shape.
create table if not exists public.bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  question_id text not null,
  created_at timestamptz not null default now(),
  unique (user_id, question_id)
);

alter table public.bookmarks enable row level security;

drop policy if exists "Bookmarks are viewable by owner" on public.bookmarks;
create policy "Bookmarks are viewable by owner"
  on public.bookmarks for select
  using (auth.uid() = user_id);

drop policy if exists "Bookmarks are insertable by owner" on public.bookmarks;
create policy "Bookmarks are insertable by owner"
  on public.bookmarks for insert
  with check (auth.uid() = user_id);

-- toggleBookmark() needs to remove a bookmark, not just add one
drop policy if exists "Bookmarks are deletable by owner" on public.bookmarks;
create policy "Bookmarks are deletable by owner"
  on public.bookmarks for delete
  using (auth.uid() = user_id);

-- 3. Study-notes reading progress ---------------------------------------
-- One row per (topic, section) a user has marked read. Same text-id
-- caveat as bookmarks — topic_id/section_id match the existing
-- NoteSection shape, not a foreign key yet.
create table if not exists public.notes_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  topic_id text not null,
  section_id text not null,
  read_at timestamptz not null default now(),
  unique (user_id, topic_id, section_id)
);

create index if not exists notes_progress_user_topic_idx
  on public.notes_progress (user_id, topic_id);

alter table public.notes_progress enable row level security;

drop policy if exists "Notes progress is viewable by owner" on public.notes_progress;
create policy "Notes progress is viewable by owner"
  on public.notes_progress for select
  using (auth.uid() = user_id);

-- Marking a section read is a one-way action in the existing client
-- (markSectionRead has no "unmark" counterpart), so insert-only is
-- enough — no update/delete policy.
drop policy if exists "Notes progress is insertable by owner" on public.notes_progress;
create policy "Notes progress is insertable by owner"
  on public.notes_progress for insert
  with check (auth.uid() = user_id);
