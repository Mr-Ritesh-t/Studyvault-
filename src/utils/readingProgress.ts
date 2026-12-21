export interface ReadingProgressItem {
  noteId: string
  title: string
  subjectName?: string
  chapterTitle?: string
  pageNumber: number
  updatedAt: string
}

const PROGRESS_KEY = 'studyvault_reading_progress_v1'
const ANNOUNCEMENT_KEY = 'studyvault_announcement_v1'

function getProgressKey(userId: string): string {
  return `${PROGRESS_KEY}_${encodeURIComponent(userId)}`
}

export function saveReadingProgress(userId: string, item: ReadingProgressItem): void {
  const existing = getReadingProgress(userId)
  const filtered = existing.filter((i) => i.noteId !== item.noteId)
  const next = [item, ...filtered].slice(0, 6)
  localStorage.setItem(getProgressKey(userId), JSON.stringify(next))
}

export function getReadingProgress(userId: string): ReadingProgressItem[] {
  try {
    const raw = localStorage.getItem(getProgressKey(userId))
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter((item): item is ReadingProgressItem =>
      item !== null &&
      typeof item === 'object' &&
      typeof item.noteId === 'string' &&
      typeof item.title === 'string' &&
      Number.isInteger(item.pageNumber) &&
      item.pageNumber > 0 &&
      typeof item.updatedAt === 'string'
    )
  } catch {
    return []
  }
}

export function getAnnouncement(): string {
  return localStorage.getItem(ANNOUNCEMENT_KEY) ?? ''
}

export function setAnnouncement(text: string): void {
  if (text.trim()) {
    localStorage.setItem(ANNOUNCEMENT_KEY, text.trim())
  } else {
    localStorage.removeItem(ANNOUNCEMENT_KEY)
  }
}
