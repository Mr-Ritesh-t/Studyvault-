import { z } from 'zod'

export const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
})

export const registerSchema = z
  .object({
    full_name: z.string().min(2, 'Full name must be at least 2 characters').max(100),
    email: z.string().email('Please enter a valid email address'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirm_password: z.string(),
  })
  .refine((data) => data.password === data.confirm_password, {
    message: 'Passwords do not match',
    path: ['confirm_password'],
  })

export const forgotPasswordSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
})

export const subjectSchema = z.object({
  name: z.string().min(2, 'Subject name is required').max(100),
  description: z.string().max(500).default(''),
  icon: z.string().min(1, 'Please select an icon'),
  is_published: z.boolean().default(true),
})

export const chapterSchema = z.object({
  subject_id: z.string().min(1, 'Please select a subject'),
  title: z.string().min(2, 'Chapter title is required').max(150),
  description: z.string().max(500).default(''),
  chapter_number: z.coerce.number().int().positive('Must be a positive number'),
  is_published: z.boolean().default(true),
})

export const noteSchema = z.object({
  subject_id: z.string().min(1, 'Please select a subject'),
  chapter_id: z.string().min(1, 'Please select a chapter'),
  title: z.string().min(2, 'Note title is required').max(150),
  description: z.string().max(600).default(''),
  allow_download: z.boolean().default(true),
  is_published: z.boolean().default(true),
})

export const noteRequestSchema = z
  .object({
    subject_id: z.string().min(1, 'Please select a subject'),
    chapter_id: z.string().optional(),
    custom_chapter: z.string().max(120).optional(),
    requested_title: z.string().min(3, 'Please enter the note title you need').max(150),
    description: z.string().max(600).default(''),
  })
  .refine(
    (data) => Boolean(data.chapter_id) || Boolean(data.custom_chapter && data.custom_chapter.trim().length > 0),
    {
      message: 'Select an existing chapter or enter a custom chapter/topic',
      path: ['custom_chapter'],
    }
  )

export type LoginInput = z.infer<typeof loginSchema>
export type RegisterInput = z.infer<typeof registerSchema>
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>
export type SubjectInput = z.infer<typeof subjectSchema>
export type ChapterInput = z.infer<typeof chapterSchema>
export type NoteInput = z.infer<typeof noteSchema>
export type NoteRequestFormInput = z.input<typeof noteRequestSchema>
export type NoteRequestInput = z.infer<typeof noteRequestSchema>
