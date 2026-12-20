import { supabase } from '@/integrations/supabase/client'
import type {
  AnnotationType,
  Doubt,
  DoubtMessage,
  DoubtStatus,
  PdfAnnotation,
} from '@/types'
import { sanitizeFilename } from '@/utils'

const ATTACHMENTS_BUCKET = 'doubt-attachments'

function requireSupabase() {
  if (!supabase) {
    throw new Error('Supabase is not configured. Check your .env file.')
  }
  return supabase
}

// ---------------------------------------------------------------------------
// PDF ANNOTATIONS
// ---------------------------------------------------------------------------
export async function fetchPdfAnnotations(noteId: string): Promise<PdfAnnotation[]> {
  const sb = requireSupabase()
  const { data, error } = await sb
    .from('pdf_annotations')
    .select('*')
    .eq('note_id', noteId)
    .order('created_at', { ascending: true })
  if (error) throw error
  return (data ?? []) as PdfAnnotation[]
}

export async function createPdfAnnotation(payload: {
  note_id: string
  user_id: string
  page_number: number
  annotation_type: AnnotationType
  selected_text?: string | null
  rect_x?: number | null
  rect_y?: number | null
  rect_width?: number | null
  rect_height?: number | null
  color?: string
}): Promise<PdfAnnotation> {
  const sb = requireSupabase()
  const { data, error } = await sb
    .from('pdf_annotations')
    .insert({ ...payload, color: payload.color ?? '#22C55E' })
    .select()
    .single()
  if (error) throw error
  return data as PdfAnnotation
}

export async function deletePdfAnnotation(id: string): Promise<void> {
  const sb = requireSupabase()
  const { error } = await sb.from('pdf_annotations').delete().eq('id', id)
  if (error) throw error
}

// ---------------------------------------------------------------------------
// DOUBTS
// ---------------------------------------------------------------------------
export async function fetchDoubts(options?: { userId?: string; status?: DoubtStatus | 'all' }): Promise<Doubt[]> {
  const sb = requireSupabase()
  let query = sb
    .from('doubts')
    .select(
      '*, note:notes(id, title, file_path), subject:subjects(id, name), chapter:chapters(id, title, chapter_number), student:profiles(id, full_name, email), annotation:pdf_annotations(*)'
    )
    .order('updated_at', { ascending: false })

  if (options?.userId) query = query.eq('user_id', options.userId)
  if (options?.status && options.status !== 'all') query = query.eq('status', options.status)

  const { data, error } = await query
  if (error) throw error
  return (data ?? []) as Doubt[]
}

export async function fetchDoubtById(id: string): Promise<Doubt | null> {
  const sb = requireSupabase()
  const { data, error } = await sb
    .from('doubts')
    .select(
      '*, note:notes(id, title, file_path), subject:subjects(id, name), chapter:chapters(id, title, chapter_number), student:profiles(id, full_name, email), annotation:pdf_annotations(*)'
    )
    .eq('id', id)
    .maybeSingle()
  if (error) throw error
  return data as Doubt | null
}

export async function createDoubt(payload: {
  user_id: string
  note_id: string
  subject_id: string
  chapter_id: string
  annotation_id?: string | null
  page_number: number
  selected_text?: string | null
  question: string
}): Promise<Doubt> {
  const sb = requireSupabase()
  const { data, error } = await sb
    .from('doubts')
    .insert({ ...payload, status: 'pending' })
    .select()
    .single()
  if (error) throw error

  // Insert the initial question as the first conversation message
  await sb.from('doubt_messages').insert({
    doubt_id: data.id,
    sender_id: payload.user_id,
    sender_role: 'student',
    message: payload.question,
  })

  return data as Doubt
}

export async function updateDoubtStatus(
  id: string,
  status: DoubtStatus,
  studentId?: string,
  noteTitle?: string
): Promise<void> {
  const sb = requireSupabase()
  const { error } = await sb.from('doubts').update({ status }).eq('id', id)
  if (error) throw error

  if (studentId) {
    await sb.from('notifications').insert({
      user_id: studentId,
      title: 'Doubt Status Updated',
      message: `Your doubt${noteTitle ? ` on "${noteTitle}"` : ''} is now ${status.replace('_', ' ')}.`,
      type: 'request_update',
    })
  }
}

// ---------------------------------------------------------------------------
// DOUBT MESSAGES & ATTACHMENTS
// ---------------------------------------------------------------------------
export async function fetchDoubtMessages(doubtId: string): Promise<DoubtMessage[]> {
  const sb = requireSupabase()
  const { data, error } = await sb
    .from('doubt_messages')
    .select('*, sender:profiles(id, full_name, email, role)')
    .eq('doubt_id', doubtId)
    .order('created_at', { ascending: true })
  if (error) throw error
  return (data ?? []) as DoubtMessage[]
}

export async function sendDoubtMessage(payload: {
  doubt_id: string
  sender_id: string
  sender_role: 'student' | 'admin'
  message: string
  attachment?: File | null
  notify_student_id?: string
  note_title?: string
}): Promise<DoubtMessage> {
  const sb = requireSupabase()
  let attachment_path: string | null = null
  let attachment_name: string | null = null

  if (payload.attachment && payload.sender_role === 'admin') {
    const path = `${payload.doubt_id}/${Date.now()}_${sanitizeFilename(payload.attachment.name)}`
    const { error: upErr } = await sb.storage
      .from(ATTACHMENTS_BUCKET)
      .upload(path, payload.attachment, { upsert: false, contentType: payload.attachment.type })
    if (upErr) throw upErr
    attachment_path = path
    attachment_name = payload.attachment.name
  }

  const { data, error } = await sb
    .from('doubt_messages')
    .insert({
      doubt_id: payload.doubt_id,
      sender_id: payload.sender_id,
      sender_role: payload.sender_role,
      message: payload.message,
      attachment_path,
      attachment_name,
    })
    .select('*, sender:profiles(id, full_name, email, role)')
    .single()
  if (error) throw error

  if (payload.sender_role === 'admin') {
    await sb.from('doubts').update({ status: 'answered' }).eq('id', payload.doubt_id)
    if (payload.notify_student_id) {
      await sb.from('notifications').insert({
        user_id: payload.notify_student_id,
        title: 'Admin Answered Your Doubt',
        message: `You received a response${payload.note_title ? ` on "${payload.note_title}"` : ''}.`,
        type: 'request_completed',
      })
    }
  }

  return data as DoubtMessage
}

export async function getAttachmentSignedUrl(path: string): Promise<string | null> {
  const sb = requireSupabase()
  const { data, error } = await sb.storage.from(ATTACHMENTS_BUCKET).createSignedUrl(path, 60 * 15)
  if (error || !data) return null
  return data.signedUrl
}
