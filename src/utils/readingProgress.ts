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

export function saveReadingProgress(item: ReadingProgressItem): void {
  try {
    const existing = getReadingProgress()
    const filtered = existing.filter((i) => i.noteId !== item.noteId)
    const next = [item, ...filtered].slice(0, 6)
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(next))
  } catch {
    // ignore storage errors
  }
}

export function getReadingProgress(): ReadingProgressItem[] {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY)
    return raw ? (JSON.parse(raw) as ReadingProgressItem[]) : []
  } catch {
    return []
  }
}

export function getAnnouncement(): string {
  try {
    return localStorage.getItem(ANNOUNCEMENT_KEY) ?? ''
  } catch {
    return ''
  }
}

export function setAnnouncement(text: string): void {
  try {
    if (text.trim()) {
      localStorage.setItem(ANNOUNCEMENT_KEY, text.trim())
    } else {
      localStorage.removeItem(ANNOUNCEMENT_KEY)
    }
  } catch {
    // ignore storage errors
  }
}
