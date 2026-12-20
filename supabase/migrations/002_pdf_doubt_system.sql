-- ============================================================================
-- StudyVault Migration 002: Admin-Answered PDF Doubt System (NO AI)
-- Tables: pdf_annotations, doubts, doubt_messages
-- Run this in Supabase Dashboard -> SQL Editor -> New Query.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. ENUMS
-- ----------------------------------------------------------------------------
do $$ begin
  create type public.doubt_status as enum (
    'pending',
    'in_progress',
    'answered',
    'resolved',
    'reopened'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.annotation_type as enum (
    'highlight',
    'paragraph_mark',
    'rectangle',
    'circle'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.sender_role as enum (
    'student',
    'admin'
  );
exception when duplicate_object then null; end $$;

-- ----------------------------------------------------------------------------
-- 2. TABLES
-- ----------------------------------------------------------------------------

-- PDF Annotations (text highlights, confusing paragraph marks, rectangles, circles)
create table if not exists public.pdf_annotations (
  id uuid primary key default gen_random_uuid(),
  note_id uuid not null references public.notes(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  page_number integer not null check (page_number > 0),
  annotation_type public.annotation_type not null default 'highlight',
  selected_text text,
  -- Normalized coordinates (0..1 relative to page width/height)
  rect_x double precision,
  rect_y double precision,
  rect_width double precision,
  rect_height double precision,
  color text not null default '#22C55E',
  created_at timestamptz not null default now()
);

-- Student Doubts (linked to note, subject, chapter, page, and optional annotation)
create table if not exists public.doubts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  note_id uuid not null references public.notes(id) on delete cascade,
  subject_id uuid not null references public.subjects(id) on delete cascade,
  chapter_id uuid not null references public.chapters(id) on delete cascade,
  annotation_id uuid references public.pdf_annotations(id) on delete set null,
  page_number integer not null check (page_number > 0),
  selected_text text,
  question text not null,
  status public.doubt_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Doubt Conversation Messages (student follow-ups & manual admin responses)
create table if not exists public.doubt_messages (
  id uuid primary key default gen_random_uuid(),
  doubt_id uuid not null references public.doubts(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  sender_role public.sender_role not null,
  message text not null,
  attachment_path text,
  attachment_name text,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 3. INDEXES
-- ----------------------------------------------------------------------------
create index if not exists idx_pdf_annotations_note_user on public.pdf_annotations(note_id, user_id);
create index if not exists idx_doubts_user_id on public.doubts(user_id);
create index if not exists idx_doubts_note_id on public.doubts(note_id);
create index if not exists idx_doubts_status on public.doubts(status);
create index if not exists idx_doubt_messages_doubt_id on public.doubt_messages(doubt_id, created_at);

-- ----------------------------------------------------------------------------
-- 4. UPDATED_AT TRIGGER
-- ----------------------------------------------------------------------------
drop trigger if exists trg_doubts_updated_at on public.doubts;
create trigger trg_doubts_updated_at
  before update on public.doubts
  for each row execute function public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 5. ROW LEVEL SECURITY (RLS)
-- ----------------------------------------------------------------------------
alter table public.pdf_annotations enable row level security;
alter table public.doubts enable row level security;
alter table public.doubt_messages enable row level security;

-- PDF ANNOTATIONS
create policy "Users view own annotations or admins view all"
  on public.pdf_annotations for select
  using (auth.uid() = user_id or public.is_admin());

create policy "Students create own annotations"
  on public.pdf_annotations for insert
  with check (auth.uid() = user_id and public.is_active_user());

create policy "Users delete own annotations"
  on public.pdf_annotations for delete
  using (auth.uid() = user_id or public.is_admin());

-- DOUBTS
create policy "Students view own doubts or admins view all"
  on public.doubts for select
  using (auth.uid() = user_id or public.is_admin());

create policy "Students create own doubts with pending status"
  on public.doubts for insert
  with check (
    auth.uid() = user_id
    and public.is_active_user()
    and status = 'pending'
  );

create policy "Students can only resolve or reopen own doubts"
  on public.doubts for update
  using (auth.uid() = user_id and public.is_active_user())
  with check (
    auth.uid() = user_id
    and status in ('resolved', 'reopened')
  );

create policy "Admins can update any doubt"
  on public.doubts for update
  using (public.is_admin())
  with check (public.is_admin());

-- DOUBT MESSAGES
create policy "Users view messages in own doubts or admins view all"
  on public.doubt_messages for select
  using (
    public.is_admin()
    or exists (
      select 1 from public.doubts d
      where d.id = doubt_messages.doubt_id
        and d.user_id = auth.uid()
    )
  );

create policy "Students send student messages in own doubts only"
  on public.doubt_messages for insert
  with check (
    auth.uid() = sender_id
    and sender_role = 'student'
    and public.is_active_user()
    and exists (
      select 1 from public.doubts d
      where d.id = doubt_messages.doubt_id
        and d.user_id = auth.uid()
    )
  );

create policy "Admins send admin messages in any doubt"
  on public.doubt_messages for insert
  with check (
    auth.uid() = sender_id
    and sender_role = 'admin'
    and public.is_admin()
  );

-- ----------------------------------------------------------------------------
-- 6. PRIVATE STORAGE BUCKET FOR ADMIN ANSWER ATTACHMENTS
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('doubt-attachments', 'doubt-attachments', false)
on conflict (id) do nothing;

create policy "Admins upload doubt attachments"
  on storage.objects for insert
  with check (bucket_id = 'doubt-attachments' and public.is_admin());

create policy "Admins and owning students read doubt attachments"
  on storage.objects for select
  using (
    bucket_id = 'doubt-attachments'
    and auth.uid() is not null
    and (
      public.is_admin()
      or exists (
        select 1 from public.doubt_messages dm
        join public.doubts d on d.id = dm.doubt_id
        where dm.attachment_path = storage.objects.name
          and d.user_id = auth.uid()
      )
    )
  );
