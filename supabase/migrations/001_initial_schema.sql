-- ============================================================================
-- StudyVault Database Schema, Row Level Security & Storage Policies
-- Run this migration in your Supabase SQL Editor (or via supabase db push).
-- ============================================================================

-- Enable UUID generation
create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. ENUMS
-- ----------------------------------------------------------------------------
do $$ begin
  create type public.user_role as enum ('student', 'admin');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.request_status as enum (
    'pending',
    'under_review',
    'approved',
    'rejected',
    'completed'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.notification_type as enum (
    'note_uploaded',
    'request_update',
    'request_completed',
    'system'
  );
exception when duplicate_object then null; end $$;

-- ----------------------------------------------------------------------------
-- 2. TABLES
-- ----------------------------------------------------------------------------

-- Profiles (linked to auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null unique,
  role public.user_role not null default 'student',
  avatar_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Subjects
create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null default '',
  icon text not null default 'BookOpen',
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Chapters
create table if not exists public.chapters (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects(id) on delete cascade,
  title text not null,
  description text not null default '',
  chapter_number integer not null check (chapter_number > 0),
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  unique (subject_id, chapter_number)
);

-- Notes (metadata only; files live in private Supabase Storage bucket)
create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects(id) on delete cascade,
  chapter_id uuid not null references public.chapters(id) on delete cascade,
  title text not null,
  description text not null default '',
  file_path text not null,
  file_type text not null,
  file_size bigint not null check (file_size >= 0),
  allow_download boolean not null default true,
  is_published boolean not null default true,
  uploaded_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Note Requests
create table if not exists public.note_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  subject_id uuid not null references public.subjects(id) on delete cascade,
  chapter_id uuid references public.chapters(id) on delete set null,
  custom_chapter text,
  requested_title text not null,
  description text not null default '',
  status public.request_status not null default 'pending',
  admin_response text,
  related_note_id uuid references public.notes(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Bookmarks
create table if not exists public.bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  note_id uuid not null references public.notes(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, note_id)
);

-- Notifications
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  message text not null,
  type public.notification_type not null default 'system',
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 3. INDEXES
-- ----------------------------------------------------------------------------
create index if not exists idx_chapters_subject_id on public.chapters(subject_id);
create index if not exists idx_notes_subject_id on public.notes(subject_id);
create index if not exists idx_notes_chapter_id on public.notes(chapter_id);
create index if not exists idx_notes_published on public.notes(is_published);
create index if not exists idx_requests_user_id on public.note_requests(user_id);
create index if not exists idx_requests_status on public.note_requests(status);
create index if not exists idx_bookmarks_user_id on public.bookmarks(user_id);
create index if not exists idx_notifications_user_id on public.notifications(user_id, is_read);

-- ----------------------------------------------------------------------------
-- 4. HELPER FUNCTIONS & TRIGGERS
-- ----------------------------------------------------------------------------

-- Updated_at trigger
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_subjects_updated_at on public.subjects;
create trigger trg_subjects_updated_at
  before update on public.subjects
  for each row execute function public.handle_updated_at();

drop trigger if exists trg_notes_updated_at on public.notes;
create trigger trg_notes_updated_at
  before update on public.notes
  for each row execute function public.handle_updated_at();

drop trigger if exists trg_note_requests_updated_at on public.note_requests;
create trigger trg_note_requests_updated_at
  before update on public.note_requests
  for each row execute function public.handle_updated_at();

-- Trusted server-side admin check (reads profiles table, NOT client metadata)
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
      and is_active = true
  );
$$;

-- Active user check
create or replace function public.is_active_user()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and is_active = true
  );
$$;

-- Auto-create student profile on signup (NEVER allows admin role from client)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email, role, is_active)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    new.email,
    'student',
    true
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 5. ROW LEVEL SECURITY (RLS)
-- ----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.subjects enable row level security;
alter table public.chapters enable row level security;
alter table public.notes enable row level security;
alter table public.note_requests enable row level security;
alter table public.bookmarks enable row level security;
alter table public.notifications enable row level security;

-- PROFILES
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Admins can view all profiles"
  on public.profiles for select
  using (public.is_admin());

create policy "Users can update own non-privileged profile fields"
  on public.profiles for update
  using (auth.uid() = id and public.is_active_user())
  with check (
    auth.uid() = id
    and role = (select role from public.profiles where id = auth.uid())
    and is_active = (select is_active from public.profiles where id = auth.uid())
  );

create policy "Admins can update any profile"
  on public.profiles for update
  using (public.is_admin());

-- SUBJECTS
create policy "Authenticated users can view published subjects"
  on public.subjects for select
  using (auth.uid() is not null and public.is_active_user() and (is_published = true or public.is_admin()));

create policy "Admins can manage subjects"
  on public.subjects for all
  using (public.is_admin())
  with check (public.is_admin());

-- CHAPTERS
create policy "Authenticated users can view published chapters"
  on public.chapters for select
  using (auth.uid() is not null and public.is_active_user() and (is_published = true or public.is_admin()));

create policy "Admins can manage chapters"
  on public.chapters for all
  using (public.is_admin())
  with check (public.is_admin());

-- NOTES
create policy "Authenticated users can view published notes"
  on public.notes for select
  using (auth.uid() is not null and public.is_active_user() and (is_published = true or public.is_admin()));

create policy "Admins can manage notes"
  on public.notes for all
  using (public.is_admin())
  with check (public.is_admin());

-- NOTE REQUESTS
create policy "Students can view own requests"
  on public.note_requests for select
  using (auth.uid() = user_id or public.is_admin());

create policy "Students can create own requests"
  on public.note_requests for insert
  with check (
    auth.uid() = user_id
    and public.is_active_user()
    and status = 'pending'
    and admin_response is null
    and related_note_id is null
  );

create policy "Admins can update requests"
  on public.note_requests for update
  using (public.is_admin())
  with check (public.is_admin());

create policy "Admins can delete requests"
  on public.note_requests for delete
  using (public.is_admin());

-- BOOKMARKS
create policy "Students manage own bookmarks"
  on public.bookmarks for all
  using (auth.uid() = user_id and public.is_active_user())
  with check (auth.uid() = user_id and public.is_active_user());

-- NOTIFICATIONS
create policy "Users view own notifications"
  on public.notifications for select
  using (auth.uid() = user_id);

create policy "Users mark own notifications read"
  on public.notifications for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Admins can create notifications"
  on public.notifications for insert
  with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- 6. PRIVATE STORAGE BUCKET & POLICIES
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('study-notes', 'study-notes', false)
on conflict (id) do nothing;

create policy "Authenticated active users can read published note files"
  on storage.objects for select
  using (
    bucket_id = 'study-notes'
    and auth.uid() is not null
    and public.is_active_user()
    and (
      public.is_admin()
      or exists (
        select 1 from public.notes n
        where n.file_path = storage.objects.name
          and n.is_published = true
      )
    )
  );

create policy "Admins can upload note files"
  on storage.objects for insert
  with check (bucket_id = 'study-notes' and public.is_admin());

create policy "Admins can update note files"
  on storage.objects for update
  using (bucket_id = 'study-notes' and public.is_admin());

create policy "Admins can delete note files"
  on storage.objects for delete
  using (bucket_id = 'study-notes' and public.is_admin());
