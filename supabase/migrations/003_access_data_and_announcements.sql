-- Keep disabled accounts out of user-owned data and provide shared subject counts,
-- announcements, and atomic creation of a doubt with its first message.

drop policy if exists "Students can view own requests" on public.note_requests;
create policy "Students can view own requests"
  on public.note_requests for select
  using ((auth.uid() = user_id and public.is_active_user()) or public.is_admin());

drop policy if exists "Users view own notifications" on public.notifications;
create policy "Users view own notifications"
  on public.notifications for select
  using (auth.uid() = user_id and public.is_active_user());

drop policy if exists "Users mark own notifications read" on public.notifications;
create policy "Users mark own notifications read"
  on public.notifications for update
  using (auth.uid() = user_id and public.is_active_user())
  with check (auth.uid() = user_id and public.is_active_user());

drop policy if exists "Users view own annotations or admins view all" on public.pdf_annotations;
create policy "Users view own annotations or admins view all"
  on public.pdf_annotations for select
  using ((auth.uid() = user_id and public.is_active_user()) or public.is_admin());

drop policy if exists "Users delete own annotations" on public.pdf_annotations;
create policy "Users delete own annotations"
  on public.pdf_annotations for delete
  using ((auth.uid() = user_id and public.is_active_user()) or public.is_admin());

drop policy if exists "Students view own doubts or admins view all" on public.doubts;
create policy "Students view own doubts or admins view all"
  on public.doubts for select
  using ((auth.uid() = user_id and public.is_active_user()) or public.is_admin());

drop policy if exists "Students can only resolve or reopen own doubts" on public.doubts;
create policy "Students can only resolve or reopen own doubts"
  on public.doubts for update
  using (auth.uid() = user_id and public.is_active_user())
  with check (
    auth.uid() = user_id
    and public.is_active_user()
    and status in ('resolved', 'reopened')
  );

drop policy if exists "Users view messages in own doubts or admins view all" on public.doubt_messages;
create policy "Users view messages in own doubts or admins view all"
  on public.doubt_messages for select
  using (
    public.is_admin()
    or (
      public.is_active_user()
      and exists (
        select 1 from public.doubts d
        where d.id = doubt_messages.doubt_id
          and d.user_id = auth.uid()
      )
    )
  );

drop policy if exists "Admins and owning students read doubt attachments" on storage.objects;
create policy "Admins and owning students read doubt attachments"
  on storage.objects for select
  using (
    bucket_id = 'doubt-attachments'
    and auth.uid() is not null
    and public.is_active_user()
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

create table if not exists public.announcements (
  id smallint primary key default 1 check (id = 1),
  message text not null default '',
  updated_at timestamptz not null default now()
);

alter table public.announcements enable row level security;
grant select, insert, update, delete on public.announcements to authenticated;

drop policy if exists "Active users can read announcement" on public.announcements;
create policy "Active users can read announcement"
  on public.announcements for select
  using (public.is_active_user());

drop policy if exists "Admins manage announcements" on public.announcements;
create policy "Admins manage announcements"
  on public.announcements for all
  using (public.is_admin())
  with check (public.is_admin());

insert into public.announcements (id, message)
values (1, '')
on conflict (id) do nothing;

create or replace function public.get_subject_counts(only_published boolean)
returns table (subject_id uuid, chapter_count bigint, note_count bigint)
language sql
stable
security invoker
as $$
  select
    s.id,
    count(distinct c.id) filter (
      where not only_published or c.is_published
    ),
    count(distinct n.id) filter (
      where not only_published or (c.is_published and n.is_published)
    )
  from public.subjects s
  left join public.chapters c on c.subject_id = s.id
  left join public.notes n on n.chapter_id = c.id
  where not only_published or s.is_published
  group by s.id;
$$;

revoke all on function public.get_subject_counts(boolean) from public;
grant execute on function public.get_subject_counts(boolean) to authenticated;

create or replace function public.get_chapter_note_counts(chapter_ids uuid[], only_published boolean)
returns table (chapter_id uuid, note_count bigint)
language sql
stable
security invoker
as $$
  select c.id, count(n.id) filter (
    where not only_published or n.is_published
  )
  from public.chapters c
  left join public.notes n on n.chapter_id = c.id
  where c.id = any(chapter_ids)
    and (not only_published or c.is_published)
  group by c.id;
$$;

revoke all on function public.get_chapter_note_counts(uuid[], boolean) from public;
grant execute on function public.get_chapter_note_counts(uuid[], boolean) to authenticated;

create or replace function public.create_doubt_with_message(
  p_note_id uuid,
  p_subject_id uuid,
  p_chapter_id uuid,
  p_annotation_id uuid,
  p_page_number integer,
  p_selected_text text,
  p_question text
)
returns public.doubts
language plpgsql
security invoker
as $$
declare
  created_doubt public.doubts;
  note_subject_id uuid;
  note_chapter_id uuid;
  note_published boolean;
begin
  if p_page_number < 1 then
    raise exception 'Page number must be positive';
  end if;
  if btrim(coalesce(p_question, '')) = '' then
    raise exception 'Question is required';
  end if;

  if not public.is_active_user() then
    raise exception 'Your account is disabled';
  end if;

  select n.subject_id, n.chapter_id, n.is_published
  into note_subject_id, note_chapter_id, note_published
  from public.notes n
  where n.id = p_note_id;

  if note_published is null then
    raise exception 'Note not found';
  end if;
  if not note_published then
    raise exception 'Note is not published';
  end if;
  if note_subject_id <> p_subject_id or note_chapter_id <> p_chapter_id then
    raise exception 'Note, subject, and chapter do not match';
  end if;

  if p_annotation_id is not null then
    if not exists (
      select 1
      from public.pdf_annotations a
      where a.id = p_annotation_id
        and a.note_id = p_note_id
        and a.user_id = auth.uid()
    ) then
      raise exception 'Annotation is invalid';
    end if;
  end if;

  insert into public.doubts (
    user_id, note_id, subject_id, chapter_id, annotation_id,
    page_number, selected_text, question, status
  )
  values (
    auth.uid(), p_note_id, p_subject_id, p_chapter_id, p_annotation_id,
    p_page_number, p_selected_text, p_question, 'pending'
  )
  returning * into created_doubt;

  insert into public.doubt_messages (doubt_id, sender_id, sender_role, message)
  values (created_doubt.id, auth.uid(), 'student', p_question);

  return created_doubt;
end;
$$;

revoke all on function public.create_doubt_with_message(uuid, uuid, uuid, uuid, integer, text, text) from public;
grant execute on function public.create_doubt_with_message(uuid, uuid, uuid, uuid, integer, text, text) to authenticated;
