-- THEOREM: admin flag + documents metadata table.
--
-- Files themselves (PDFs, images, whatever format the admin uploads)
-- live in Cloudflare R2, not Supabase Storage — see chat for why
-- (egress cost). This table only stores metadata about each file:
-- what it is, where it lives in R2, who uploaded it. The mobile app
-- reads this table (cheap — it's just text rows) then downloads the
-- actual file bytes straight from R2 (free egress there).
--
-- Run after 0001_init.sql and 0002_persistence_tables.sql. Same
-- conventions as before: owner/role-based RLS, drop-then-create
-- policies so this file is safely re-runnable.

-- 1. Admin flag on profiles ----------------------------------------------
-- A simple boolean is enough for now (one admin role) — if you later
-- need multiple permission levels (e.g. an editor who can't delete),
-- this can become a text `role` column instead without breaking
-- anything that reads it as boolean-ish.
alter table public.profiles
  add column if not exists is_admin boolean not null default false;

-- Deliberately no RLS change needed here: the existing "owner can
-- update own profile" policy from 0001_init.sql already lets a user
-- update their own row — including, in theory, their own is_admin
-- column. That's a real gap; closing it needs a trigger, not a policy
-- (RLS can't restrict which *columns* an owner-scoped update touches).
-- See the trigger below.
create or replace function public.prevent_self_admin_grant()
returns trigger as $$
begin
  -- Only blocks a user flipping their OWN is_admin flag via the client.
  -- Grant admin access by running an UPDATE directly in the SQL editor
  -- (as yourself, with full DB access) instead — that bypasses this
  -- trigger since it's not going through the RLS-scoped client API path
  -- in the same way, but more importantly: this trigger only fires on
  -- row UPDATEs where auth.uid() = the row being changed, which the
  -- SQL editor's elevated connection doesn't run under.
  if new.is_admin is distinct from old.is_admin and auth.uid() = old.id then
    new.is_admin := old.is_admin;
  end if;
  return new;
end;
$$ language plpgsql security definer set search_path = public;

drop trigger if exists prevent_self_admin_grant_trigger on public.profiles;
create trigger prevent_self_admin_grant_trigger
  before update on public.profiles
  for each row execute procedure public.prevent_self_admin_grant();

-- 2. Documents ------------------------------------------------------------
create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  -- Matches the existing text-id convention used by subjects/topics in
  -- the app (data/mockSubjects.ts) rather than a foreign key, since
  -- subjects/topics aren't a database table yet.
  subject_id text,
  topic_id text,
  document_type text not null check (document_type in ('past_question', 'study_note', 'course_outline', 'other')),
  -- Where the actual file lives in R2 — the bucket key, not a full URL,
  -- so switching buckets/domains later doesn't require a data migration.
  file_key text not null,
  file_name text not null,
  file_size_bytes bigint,
  mime_type text,
  -- Lets an admin upload a draft and publish it later, rather than it
  -- appearing in the app the instant the file finishes uploading.
  is_published boolean not null default false,
  uploaded_by uuid not null references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists documents_subject_topic_idx
  on public.documents (subject_id, topic_id) where is_published;

alter table public.documents enable row level security;

-- Any authenticated student can read PUBLISHED documents — this is
-- shared reference content, not per-user data, so there's no owner
-- scoping here the way profiles/cbt_attempts have.
drop policy if exists "Published documents are viewable by authenticated users" on public.documents;
create policy "Published documents are viewable by authenticated users"
  on public.documents for select
  using (is_published = true);

-- Admins can see everything, including unpublished drafts.
drop policy if exists "Admins can view all documents" on public.documents;
create policy "Admins can view all documents"
  on public.documents for select
  using (exists (select 1 from public.profiles where id = auth.uid() and is_admin = true));

drop policy if exists "Admins can insert documents" on public.documents;
create policy "Admins can insert documents"
  on public.documents for insert
  with check (exists (select 1 from public.profiles where id = auth.uid() and is_admin = true));

drop policy if exists "Admins can update documents" on public.documents;
create policy "Admins can update documents"
  on public.documents for update
  using (exists (select 1 from public.profiles where id = auth.uid() and is_admin = true));

drop policy if exists "Admins can delete documents" on public.documents;
create policy "Admins can delete documents"
  on public.documents for delete
  using (exists (select 1 from public.profiles where id = auth.uid() and is_admin = true));

drop trigger if exists set_documents_updated_at on public.documents;
create trigger set_documents_updated_at
  before update on public.documents
  for each row execute procedure public.set_updated_at();

-- 3. Making yourself an admin ----------------------------------------------
-- Run this manually in the SQL editor, once, for your own account
-- (replace the email). This is intentionally not exposed anywhere in
-- either app — granting admin access is a deliberate, one-off action
-- you take directly against the database, not a feature either app
-- surface exposes.
--
-- update public.profiles set is_admin = true
--   where id = (select id from auth.users where email = 'you@example.com');
