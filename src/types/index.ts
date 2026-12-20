export type UserRole = 'student' | 'admin'

export type RequestStatus =
  | 'pending'
  | 'under_review'
  | 'approved'
  | 'rejected'
  | 'completed'

export type NotificationType =
  | 'note_uploaded'
  | 'request_update'
  | 'request_completed'
  | 'system'

export interface Profile {
  id: string
  full_name: string
  email: string
  role: UserRole
  avatar_url?: string | null
  is_active: boolean
  created_at: string
}

export interface Subject {
  id: string
  name: string
  description: string
  icon: string
  is_published: boolean
  created_at: string
  updated_at: string
  chapter_count?: number
  note_count?: number
}

export interface Chapter {
  id: string
  subject_id: string
  title: string
  description: string
  chapter_number: number
  is_published: boolean
  created_at: string
  note_count?: number
  subject?: Pick<Subject, 'id' | 'name' | 'icon'>
}

export interface Note {
  id: string
  subject_id: string
  chapter_id: string
  title: string
  description: string
  file_path: string
  file_type: string
  file_size: number
  allow_download: boolean
  is_published: boolean
  uploaded_by?: string | null
  created_at: string
  updated_at: string
  subject?: Pick<Subject, 'id' | 'name' | 'icon'>
  chapter?: Pick<Chapter, 'id' | 'title' | 'chapter_number'>
  is_bookmarked?: boolean
}

export interface NoteRequest {
  id: string
  user_id: string
  subject_id: string
  chapter_id?: string | null
  custom_chapter?: string | null
  requested_title: string
  description: string
  status: RequestStatus
  admin_response?: string | null
  related_note_id?: string | null
  created_at: string
  updated_at: string
  subject?: Pick<Subject, 'id' | 'name'>
  chapter?: Pick<Chapter, 'id' | 'title' | 'chapter_number'> | null
  student?: Pick<Profile, 'id' | 'full_name' | 'email'>
}

export interface Bookmark {
  id: string
  user_id: string
  note_id: string
  created_at: string
  note?: Note
}

export interface Notification {
  id: string
  user_id: string
  title: string
  message: string
  type: NotificationType
  is_read: boolean
  created_at: string
}

export interface DashboardStats {
  totalSubjects: number
  totalChapters: number
  totalNotes: number
  totalStudents: number
  pendingRequests: number
  completedRequests: number
}

// ---------------------------------------------------------------------------
// PDF DOUBT SYSTEM (Admin-answered, no AI)
// ---------------------------------------------------------------------------
export type DoubtStatus =
  | 'pending'
  | 'in_progress'
  | 'answered'
  | 'resolved'
  | 'reopened'

export type AnnotationType = 'highlight' | 'paragraph_mark' | 'rectangle' | 'circle'

export interface PdfAnnotation {
  id: string
  note_id: string
  user_id: string
  page_number: number
  annotation_type: AnnotationType
  selected_text?: string | null
  rect_x?: number | null
  rect_y?: number | null
  rect_width?: number | null
  rect_height?: number | null
  color: string
  created_at: string
}

export interface Doubt {
  id: string
  user_id: string
  note_id: string
  subject_id: string
  chapter_id: string
  annotation_id?: string | null
  page_number: number
  selected_text?: string | null
  question: string
  status: DoubtStatus
  created_at: string
  updated_at: string
  note?: Pick<Note, 'id' | 'title' | 'file_path'>
  subject?: Pick<Subject, 'id' | 'name'>
  chapter?: Pick<Chapter, 'id' | 'title' | 'chapter_number'>
  student?: Pick<Profile, 'id' | 'full_name' | 'email'>
  annotation?: PdfAnnotation | null
}

export interface DoubtMessage {
  id: string
  doubt_id: string
  sender_id: string
  sender_role: 'student' | 'admin'
  message: string
  attachment_path?: string | null
  attachment_name?: string | null
  created_at: string
  sender?: Pick<Profile, 'id' | 'full_name' | 'email' | 'role'>
}

