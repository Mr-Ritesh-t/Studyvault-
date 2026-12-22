import { supabase, isSupabaseConfigured } from '@/integrations/supabase/client'
import type {
  Chapter,
  DashboardStats,
  Note,
  NoteRequest,
  Notification,
  Profile,
  RequestStatus,
  Subject,
} from '@/types'
import { generateId, loadDemoDb, removeDemoChapter, removeDemoSubject, saveDemoDb } from '@/services/demoStore'
import { sanitizeFilename } from '@/utils'
import { getAnnouncement, setAnnouncement } from '@/utils/readingProgress'

const STORAGE_BUCKET = 'study-notes'

type SubjectCountRow = { subject_id: string; chapter_count: number; note_count: number }
type ChapterCountRow = { chapter_id: string; note_count: number }

// ---------------------------------------------------------------------------
// SUBJECTS
// ---------------------------------------------------------------------------
export async function fetchSubjects(onlyPublished = false): Promise<Subject[]> {
  if (!isSupabaseConfigured || !supabase) {
    const db = loadDemoDb()
    return db.subjects
      .filter((s) => (onlyPublished ? s.is_published : true))
      .map((s) => ({
        ...s,
        chapter_count: db.chapters.filter((c) => c.subject_id === s.id && (onlyPublished ? c.is_published : true)).length,
        note_count: db.notes.filter((n) => n.subject_id === s.id && (onlyPublished ? n.is_published : true)).length,
      }))
      .sort((a, b) => a.name.localeCompare(b.name))
  }

  let query = supabase.from('subjects').select('*').order('name', { ascending: true })
  if (onlyPublished) query = query.eq('is_published', true)
  const { data: subjects, error } = await query
  if (error) throw error

  const { data: counts, error: countError } = await supabase.rpc('get_subject_counts', {
    only_published: onlyPublished,
  })

  if (!countError && counts) {
    const countRows = counts as SubjectCountRow[]
    const countBySubject = new Map(countRows.map((item) => [item.subject_id, item]))
    return (subjects ?? []).map((s) => ({
      ...s,
      chapter_count: Number(countBySubject.get(s.id)?.chapter_count ?? 0),
      note_count: Number(countBySubject.get(s.id)?.note_count ?? 0),
    }))
  }

  const [{ data: chapters }, { data: notes }] = await Promise.all([
    supabase.from('chapters').select('id, subject_id, is_published'),
    supabase.from('notes').select('id, subject_id, is_published'),
  ])

  return (subjects ?? []).map((s) => ({
    ...s,
    chapter_count: (chapters ?? []).filter((c) => c.subject_id === s.id && (onlyPublished ? c.is_published : true)).length,
    note_count: (notes ?? []).filter((n) => n.subject_id === s.id && (onlyPublished ? n.is_published : true)).length,
  }))
}

export async function createSubject(payload: Pick<Subject, 'name' | 'description' | 'icon' | 'is_published'>): Promise<Subject> {
  if (!isSupabaseConfigured || !supabase) {
    const db = loadDemoDb()
    const now = new Date().toISOString()
    const item: Subject = { id: generateId('sub'), ...payload, created_at: now, updated_at: now }
    db.subjects.push(item)
    saveDemoDb(db)
    return item
  }
  const { data, error } = await supabase.from('subjects').insert(payload).select().single()
  if (error) throw error
  return data as Subject
}

export async function updateSubject(id: string, payload: Partial<Pick<Subject, 'name' | 'description' | 'icon' | 'is_published'>>): Promise<Subject> {
  if (!isSupabaseConfigured || !supabase) {
    const db = loadDemoDb()
    const idx = db.subjects.findIndex((s) => s.id === id)
    if (idx === -1) throw new Error('Subject not found')
    db.subjects[idx] = { ...db.subjects[idx], ...payload, updated_at: new Date().toISOString() }
    saveDemoDb(db)
    return db.subjects[idx]
  }
  const { data, error } = await supabase.from('subjects').update(payload).eq('id', id).select().single()
  if (error) throw error
  return data as Subject
}

export async function deleteSubject(id: string): Promise<{ storageWarning?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    const db = loadDemoDb()
    removeDemoSubject(db, id)
    saveDemoDb(db)
    return {}
  }
  const { data: notes, error: fetchError } = await supabase.from('notes').select('file_path').eq('subject_id', id)
  if (fetchError) throw fetchError
  const { error } = await supabase.from('subjects').delete().eq('id', id)
  if (error) throw error
  const filePaths = (notes ?? []).map((note) => note.file_path).filter(Boolean)
  if (filePaths.length === 0) return {}
  const { error: storageError } = await supabase.storage.from(STORAGE_BUCKET).remove(filePaths)
  if (storageError) return { storageWarning: `Subject deleted, but some PDF files could not be removed: ${storageError.message}` }
  return {}
}

// ---------------------------------------------------------------------------
// CHAPTERS
// ---------------------------------------------------------------------------
export async function fetchChapters(subjectId?: string, onlyPublished = false): Promise<Chapter[]> {
  if (!isSupabaseConfigured || !supabase) {
    const db = loadDemoDb()
    return db.chapters
      .filter((c) => (subjectId ? c.subject_id === subjectId : true))
      .filter((c) => (onlyPublished ? c.is_published : true))
      .map((c) => ({
        ...c,
        subject: db.subjects.find((s) => s.id === c.subject_id),
        note_count: db.notes.filter((n) => n.chapter_id === c.id && (onlyPublished ? n.is_published : true)).length,
      }))
      .sort((a, b) => a.chapter_number - b.chapter_number)
  }

  let query = supabase
    .from('chapters')
    .select('*, subject:subjects(id, name, icon)')
    .order('chapter_number', { ascending: true })
  if (subjectId) query = query.eq('subject_id', subjectId)
  if (onlyPublished) query = query.eq('is_published', true)
  const { data, error } = await query
  if (error) throw error

  const chapterIds = (data ?? []).map((chapter) => chapter.id)
  if (chapterIds.length === 0) return []
  const { data: counts, error: countError } = await supabase.rpc('get_chapter_note_counts', {
    chapter_ids: chapterIds,
    only_published: onlyPublished,
  })
  if (countError) throw countError
  const countRows = (counts ?? []) as ChapterCountRow[]
  const countByChapter = new Map(countRows.map((item) => [item.chapter_id, item.note_count]))
  return (data ?? []).map((c) => ({
    ...c,
    note_count: Number(countByChapter.get(c.id) ?? 0),
  })) as Chapter[]
}

export async function createChapter(payload: Pick<Chapter, 'subject_id' | 'title' | 'description' | 'chapter_number' | 'is_published'>): Promise<Chapter> {
  if (!isSupabaseConfigured || !supabase) {
    const db = loadDemoDb()
    const item: Chapter = { id: generateId('ch'), ...payload, created_at: new Date().toISOString() }
    db.chapters.push(item)
    saveDemoDb(db)
    return item
  }
  const { data, error } = await supabase.from('chapters').insert(payload).select().single()
  if (error) throw error
  return data as Chapter
}

export async function updateChapter(id: string, payload: Partial<Pick<Chapter, 'subject_id' | 'title' | 'description' | 'chapter_number' | 'is_published'>>): Promise<Chapter> {
  if (!isSupabaseConfigured || !supabase) {
    const db = loadDemoDb()
    const idx = db.chapters.findIndex((c) => c.id === id)
    if (idx === -1) throw new Error('Chapter not found')
    db.chapters[idx] = { ...db.chapters[idx], ...payload }
    saveDemoDb(db)
    return db.chapters[idx]
  }
  const { data, error } = await supabase.from('chapters').update(payload).eq('id', id).select().single()
  if (error) throw error
  return data as Chapter
}

export async function deleteChapter(id: string): Promise<{ storageWarning?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    const db = loadDemoDb()
    removeDemoChapter(db, id)
    saveDemoDb(db)
    return {}
  }
  const { data: notes, error: fetchError } = await supabase.from('notes').select('file_path').eq('chapter_id', id)
  if (fetchError) throw fetchError
  const { error } = await supabase.from('chapters').delete().eq('id', id)
  if (error) throw error
  const filePaths = (notes ?? []).map((note) => note.file_path).filter(Boolean)
  if (filePaths.length === 0) return {}
  const { error: storageError } = await supabase.storage.from(STORAGE_BUCKET).remove(filePaths)
  if (storageError) return { storageWarning: `Chapter deleted, but some PDF files could not be removed: ${storageError.message}` }
  return {}
}

// ---------------------------------------------------------------------------
// NOTES
// ---------------------------------------------------------------------------
export async function fetchNotes(options?: {
  subjectId?: string
  chapterId?: string
  onlyPublished?: boolean
  userId?: string
  noteIds?: string[]
  limit?: number
}): Promise<Note[]> {
  if (!isSupabaseConfigured || !supabase) {
    const db = loadDemoDb()
    const bmIds = new Set(
      options?.userId
        ? db.bookmarks.filter((b) => b.user_id === options.userId).map((b) => b.note_id)
        : []
    )
    const notes = db.notes
      .filter((n) => (options?.subjectId ? n.subject_id === options.subjectId : true))
      .filter((n) => (options?.chapterId ? n.chapter_id === options.chapterId : true))
      .filter((n) => (options?.noteIds ? options.noteIds.includes(n.id) : true))
      .filter((n) => (options?.onlyPublished ? n.is_published : true))
      .map((n) => ({
        ...n,
        subject: db.subjects.find((s) => s.id === n.subject_id),
        chapter: db.chapters.find((c) => c.id === n.chapter_id),
        is_bookmarked: bmIds.has(n.id),
      }))
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    return options?.limit === undefined ? notes : notes.slice(0, options.limit)
  }

  let query = supabase
    .from('notes')
    .select('*, subject:subjects(id, name, icon), chapter:chapters(id, title, chapter_number)')
    .order('created_at', { ascending: false })
  if (options?.subjectId) query = query.eq('subject_id', options.subjectId)
  if (options?.chapterId) query = query.eq('chapter_id', options.chapterId)
  if (options?.noteIds) query = query.in('id', options.noteIds)
  if (options?.onlyPublished) query = query.eq('is_published', true)
  if (options?.limit !== undefined) query = query.limit(options.limit)
  const { data, error } = await query
  if (error) throw error

  let bmIds = new Set<string>()
  if (options?.userId) {
    const { data: bms, error: bookmarkError } = await supabase
      .from('bookmarks')
      .select('note_id')
      .eq('user_id', options.userId)
    if (bookmarkError) throw bookmarkError
    bmIds = new Set((bms ?? []).map((b) => b.note_id))
  }

  return (data ?? []).map((n) => ({
    ...n,
    is_bookmarked: bmIds.has(n.id),
  })) as Note[]
}

export async function fetchNoteById(noteId: string, userId?: string): Promise<Note | null> {
  if (!isSupabaseConfigured || !supabase) {
    return (await fetchNotes({ userId, noteIds: [noteId] }))[0] ?? null
  }

  const { data, error } = await supabase
    .from('notes')
    .select('*, subject:subjects(id, name, icon), chapter:chapters(id, title, chapter_number)')
    .eq('id', noteId)
    .maybeSingle()
  if (error) throw error
  if (!data) return null

  let isBookmarked = false
  if (userId) {
    const { data: bookmark, error: bookmarkError } = await supabase
      .from('bookmarks')
      .select('id')
      .eq('user_id', userId)
      .eq('note_id', noteId)
      .maybeSingle()
    if (bookmarkError) throw bookmarkError
    isBookmarked = Boolean(bookmark)
  }

  return { ...data, is_bookmarked: isBookmarked } as Note
}

export async function fetchAnnouncement(): Promise<string> {
  if (!isSupabaseConfigured || !supabase) return getAnnouncement()
  const { data, error } = await supabase
    .from('announcements')
    .select('message')
    .eq('id', 1)
    .maybeSingle()
  if (error) throw error
  return data?.message ?? ''
}

export async function saveAnnouncement(message: string): Promise<void> {
  const normalizedMessage = message.trim()
  if (!isSupabaseConfigured || !supabase) {
    setAnnouncement(normalizedMessage)
    return
  }
  const { error } = await supabase
    .from('announcements')
    .upsert({ id: 1, message: normalizedMessage, updated_at: new Date().toISOString() })
  if (error) throw error
}

export async function uploadNoteFile(
  payload: {
    subject_id: string
    chapter_id: string
    title: string
    description: string
    allow_download: boolean
    is_published: boolean
    uploaded_by: string
  },
  file: File
): Promise<Note> {
  const uniqueName = `${payload.subject_id}/${payload.chapter_id}/${Date.now()}_${sanitizeFilename(file.name)}`

  if (!isSupabaseConfigured || !supabase) {
    const db = loadDemoDb()
    const now = new Date().toISOString()
    const newNote: Note = {
      id: generateId('note'),
      ...payload,
      file_path: uniqueName,
      file_type: file.type || 'application/pdf',
      file_size: file.size,
      created_at: now,
      updated_at: now,
    }
    db.notes.unshift(newNote)
    saveDemoDb(db)
    return newNote
  }

  const { error: uploadError } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(uniqueName, file, { upsert: false, contentType: file.type })
  if (uploadError) throw uploadError

  const { data, error } = await supabase
    .from('notes')
    .insert({
      ...payload,
      file_path: uniqueName,
      file_type: file.type || 'application/pdf',
      file_size: file.size,
    })
    .select()
    .single()
  if (error) {
    const { error: cleanupError } = await supabase.storage.from(STORAGE_BUCKET).remove([uniqueName])
    if (cleanupError) {
      throw new Error(`${error.message}. The uploaded file also could not be removed: ${cleanupError.message}`)
    }
    throw error
  }
  return data as Note
}

export async function updateNote(
  id: string,
  payload: Partial<Pick<Note, 'title' | 'description' | 'allow_download' | 'is_published' | 'subject_id' | 'chapter_id'>>
): Promise<Note> {
  if (!isSupabaseConfigured || !supabase) {
    const db = loadDemoDb()
    const idx = db.notes.findIndex((n) => n.id === id)
    if (idx === -1) throw new Error('Note not found')
    db.notes[idx] = { ...db.notes[idx], ...payload, updated_at: new Date().toISOString() }
    saveDemoDb(db)
    return db.notes[idx]
  }
  const { data, error } = await supabase.from('notes').update(payload).eq('id', id).select().single()
  if (error) throw error
  return data as Note
}

export async function deleteNote(id: string, filePath?: string): Promise<{ storageWarning?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    const db = loadDemoDb()
    db.notes = db.notes.filter((n) => n.id !== id)
    db.bookmarks = db.bookmarks.filter((b) => b.note_id !== id)
    saveDemoDb(db)
    return {}
  }
  const { error } = await supabase.from('notes').delete().eq('id', id)
  if (error) throw error
  if (filePath) {
    const { error: storageError } = await supabase.storage.from(STORAGE_BUCKET).remove([filePath])
    if (storageError) {
      return { storageWarning: `The note was deleted, but its PDF could not be removed from storage: ${storageError.message}` }
    }
  }
  return {}
}

export async function getSignedNoteUrl(filePath: string): Promise<string | null> {
  if (!isSupabaseConfigured || !supabase) return null
  const { data, error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .createSignedUrl(filePath, 60 * 15)
  if (error) throw error
  if (!data) throw new Error('Could not create a secure link for this note.')
  return data.signedUrl
}

export async function getDownloadSignedUrl(filePath: string): Promise<string | null> {
  if (!isSupabaseConfigured || !supabase) return null
  const { data: note, error: noteError } = await supabase
    .from('notes')
    .select('allow_download')
    .eq('file_path', filePath)
    .maybeSingle()
  if (noteError) throw noteError
  if (!note?.allow_download) throw new Error('Downloading is disabled for this note.')
  return getSignedNoteUrl(filePath)
}

// ---------------------------------------------------------------------------
// BOOKMARKS
// ---------------------------------------------------------------------------
export async function toggleBookmark(userId: string, noteId: string): Promise<boolean> {
  if (!isSupabaseConfigured || !supabase) {
    const db = loadDemoDb()
    const existing = db.bookmarks.find((b) => b.user_id === userId && b.note_id === noteId)
    if (existing) {
      db.bookmarks = db.bookmarks.filter((b) => b.id !== existing.id)
      saveDemoDb(db)
      return false
    }
    db.bookmarks.push({ id: generateId('bm'), user_id: userId, note_id: noteId, created_at: new Date().toISOString() })
    saveDemoDb(db)
    return true
  }

  const { data: existing, error: lookupError } = await supabase
    .from('bookmarks')
    .select('id')
    .eq('user_id', userId)
    .eq('note_id', noteId)
    .maybeSingle()
  if (lookupError) throw lookupError

  if (existing) {
    const { error } = await supabase.from('bookmarks').delete().eq('id', existing.id)
    if (error) throw error
    return false
  }
  const { error } = await supabase.from('bookmarks').insert({ user_id: userId, note_id: noteId })
  if (error) throw error
  return true
}

export async function fetchBookmarkedNotes(userId: string): Promise<Note[]> {
  if (!isSupabaseConfigured || !supabase) {
    const all = await fetchNotes({ onlyPublished: true, userId })
    return all.filter((n) => n.is_bookmarked)
  }
  const { data, error } = await supabase.from('bookmarks').select('note_id').eq('user_id', userId)
  if (error) throw error
  const noteIds = (data ?? []).map((item) => item.note_id)
  return noteIds.length ? fetchNotes({ onlyPublished: true, userId, noteIds }) : []
}

// ---------------------------------------------------------------------------
// NOTE REQUESTS
// ---------------------------------------------------------------------------
export async function fetchNoteRequests(userId?: string): Promise<NoteRequest[]> {
  if (!isSupabaseConfigured || !supabase) {
    const db = loadDemoDb()
    return db.note_requests
      .filter((r) => (userId ? r.user_id === userId : true))
      .map((r) => ({
        ...r,
        subject: db.subjects.find((s) => s.id === r.subject_id),
        chapter: r.chapter_id ? db.chapters.find((c) => c.id === r.chapter_id) ?? null : null,
        student: db.profiles.find((p) => p.id === r.user_id),
      }))
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
  }

  let query = supabase
    .from('note_requests')
    .select('*, subject:subjects(id, name), chapter:chapters(id, title, chapter_number), student:profiles(id, full_name, email)')
    .order('created_at', { ascending: false })
  if (userId) query = query.eq('user_id', userId)
  const { data, error } = await query
  if (error) throw error
  return (data ?? []) as NoteRequest[]
}

export async function createNoteRequest(payload: {
  user_id: string
  subject_id: string
  chapter_id?: string | null
  custom_chapter?: string | null
  requested_title: string
  description: string
}): Promise<NoteRequest> {
  if (!isSupabaseConfigured || !supabase) {
    const db = loadDemoDb()
    const now = new Date().toISOString()
    const item: NoteRequest = {
      id: generateId('req'),
      ...payload,
      status: 'pending',
      admin_response: null,
      related_note_id: null,
      created_at: now,
      updated_at: now,
    }
    db.note_requests.unshift(item)
    saveDemoDb(db)
    return item
  }
  const { data, error } = await supabase
    .from('note_requests')
    .insert({ ...payload, status: 'pending' })
    .select()
    .single()
  if (error) throw error
  return data as NoteRequest
}

export async function updateNoteRequestStatus(
  id: string,
  updates: { status: RequestStatus; admin_response?: string; related_note_id?: string | null; student_id?: string; title?: string }
): Promise<{ request: NoteRequest; notificationError?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    const db = loadDemoDb()
    const idx = db.note_requests.findIndex((r) => r.id === id)
    if (idx === -1) throw new Error('Request not found')
    db.note_requests[idx] = {
      ...db.note_requests[idx],
      status: updates.status,
      admin_response: updates.admin_response ?? db.note_requests[idx].admin_response,
      related_note_id: updates.related_note_id !== undefined ? updates.related_note_id : db.note_requests[idx].related_note_id,
      updated_at: new Date().toISOString(),
    }
    if (updates.student_id) {
      db.notifications.unshift({
        id: generateId('notif'),
        user_id: updates.student_id,
        title: updates.status === 'completed' ? 'Requested Note Available' : 'Request Status Updated',
        message: `Your request "${updates.title ?? db.note_requests[idx].requested_title}" is now ${updates.status.replace('_', ' ')}.`,
        type: updates.status === 'completed' ? 'request_completed' : 'request_update',
        is_read: false,
        created_at: new Date().toISOString(),
      })
    }
    saveDemoDb(db)
    return { request: db.note_requests[idx] }
  }

  const { data, error } = await supabase
    .from('note_requests')
    .update({
      status: updates.status,
      admin_response: updates.admin_response,
      related_note_id: updates.related_note_id,
    })
    .eq('id', id)
    .select()
    .single()
  if (error) throw error

  if (updates.student_id) {
    const { error: notificationError } = await supabase.from('notifications').insert({
      user_id: updates.student_id,
      title: updates.status === 'completed' ? 'Requested Note Available' : 'Request Status Updated',
      message: `Your request "${updates.title ?? ''}" is now ${updates.status.replace('_', ' ')}.`,
      type: updates.status === 'completed' ? 'request_completed' : 'request_update',
    })
    return { request: data as NoteRequest, notificationError: notificationError?.message }
  }
  return { request: data as NoteRequest }
}

// ---------------------------------------------------------------------------
// STUDENTS (ADMIN)
// ---------------------------------------------------------------------------
export async function fetchStudents(): Promise<Profile[]> {
  if (!isSupabaseConfigured || !supabase) {
    const db = loadDemoDb()
    return db.profiles.filter((p) => p.role === 'student')
  }
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('role', 'student')
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data ?? []) as Profile[]
}

export async function toggleStudentActive(id: string, is_active: boolean): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    const db = loadDemoDb()
    const idx = db.profiles.findIndex((p) => p.id === id)
    if (idx !== -1) {
      db.profiles[idx].is_active = is_active
      saveDemoDb(db)
    }
    return
  }
  const { error } = await supabase.from('profiles').update({ is_active }).eq('id', id)
  if (error) throw error
}

// ---------------------------------------------------------------------------
// NOTIFICATIONS
// ---------------------------------------------------------------------------
export async function fetchNotifications(userId: string): Promise<Notification[]> {
  if (!isSupabaseConfigured || !supabase) {
    const db = loadDemoDb()
    return db.notifications
      .filter((n) => n.user_id === userId)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
  }
  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data ?? []) as Notification[]
}

export async function markNotificationRead(id: string): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    const db = loadDemoDb()
    const idx = db.notifications.findIndex((n) => n.id === id)
    if (idx !== -1) {
      db.notifications[idx].is_read = true
      saveDemoDb(db)
    }
    return
  }
  const { error } = await supabase.from('notifications').update({ is_read: true }).eq('id', id)
  if (error) throw error
}

export async function markAllNotificationsRead(userId: string): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    const db = loadDemoDb()
    db.notifications = db.notifications.map((n) => (n.user_id === userId ? { ...n, is_read: true } : n))
    saveDemoDb(db)
    return
  }
  const { error } = await supabase.from('notifications').update({ is_read: true }).eq('user_id', userId)
  if (error) throw error
}

// ---------------------------------------------------------------------------
// DASHBOARD STATS
// ---------------------------------------------------------------------------
export async function fetchAdminStats(): Promise<DashboardStats> {
  if (!isSupabaseConfigured || !supabase) {
    const db = loadDemoDb()
    return {
      totalSubjects: db.subjects.length,
      totalChapters: db.chapters.length,
      totalNotes: db.notes.length,
      totalStudents: db.profiles.filter((profile) => profile.role === 'student').length,
      pendingRequests: db.note_requests.filter((request) => request.status === 'pending' || request.status === 'under_review').length,
      completedRequests: db.note_requests.filter((request) => request.status === 'completed').length,
    }
  }

  const [subjects, chapters, notes, students, pendingRequests, completedRequests] = await Promise.all([
    supabase.from('subjects').select('id', { count: 'exact', head: true }),
    supabase.from('chapters').select('id', { count: 'exact', head: true }),
    supabase.from('notes').select('id', { count: 'exact', head: true }),
    supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'student'),
    supabase.from('note_requests').select('id', { count: 'exact', head: true }).in('status', ['pending', 'under_review']),
    supabase.from('note_requests').select('id', { count: 'exact', head: true }).eq('status', 'completed'),
  ])
  const error = [subjects, chapters, notes, students, pendingRequests, completedRequests].find((result) => result.error)?.error
  if (error) throw error

  return {
    totalSubjects: subjects.count ?? 0,
    totalChapters: chapters.count ?? 0,
    totalNotes: notes.count ?? 0,
    totalStudents: students.count ?? 0,
    pendingRequests: pendingRequests.count ?? 0,
    completedRequests: completedRequests.count ?? 0,
  }
}
