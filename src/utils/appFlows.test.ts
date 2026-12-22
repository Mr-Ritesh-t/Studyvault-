import { afterEach, describe, expect, it, vi } from 'vitest'
import { getRoleHomePath } from '@/utils/homeRoute'
import { getPostLoginPath } from '@/utils/homeRoute'
import { getNoteShareUrl, parseNativeNoteUrl } from '@/utils/noteLinks'
import { getPinchZoom } from '@/utils/pdfZoom'
import { normalizePdfRect } from '@/utils/pdfAnnotation'
import { getReadingProgress, saveReadingProgress } from '@/utils/readingProgress'
import { INITIAL_DEMO_DB, loadDemoDb, removeDemoChapter, removeDemoSubject, saveDemoDb } from '@/services/demoStore'
import { canDownloadNote } from '@/utils'

afterEach(() => vi.unstubAllGlobals())

describe('app entry routes', () => {
  it('opens admins and students on their subject lists', () => {
    expect(getRoleHomePath('admin')).toBe('/admin/all-subjects')
    expect(getRoleHomePath('student')).toBe('/student/subjects')
  })

  it('returns to a shared note after sign-in without allowing a cross-role route', () => {
    expect(getPostLoginPath('student', { pathname: '/shared/notes/note-1', search: '?page=4' }))
      .toBe('/shared/notes/note-1?page=4')
    expect(getPostLoginPath('student', { pathname: '/admin/notes/note-1' }))
      .toBe('/student/subjects')
  })
})

describe('shared note links', () => {
  it('uses a native reader deep link and routes it back through authentication', () => {
    const link = getNoteShareUrl('note 1', 4, true, 'https://studyvault.example')
    expect(link).toBe('app.studyvault.notes://reader/notes/note%201?page=4')
    expect(parseNativeNoteUrl(link)).toBe('/shared/notes/note%201?page=4')
    expect(parseNativeNoteUrl('https://untrusted.example/notes/note-1')).toBeNull()
  })
})

describe('PDF pinch zoom', () => {
  it('scales with the finger distance and clamps to the supported range', () => {
    expect(getPinchZoom(100, 100, 180)).toBe(180)
    expect(getPinchZoom(280, 100, 120)).toBe(300)
    expect(getPinchZoom(70, 100, 10)).toBe(50)
    expect(getPinchZoom(125, 0, 100)).toBe(125)
  })
})

describe('PDF annotation geometry', () => {
  it('normalizes reversed and out-of-page drag coordinates', () => {
    expect(normalizePdfRect(1.2, 0.8, 0.2, -0.1)).toEqual({
      rect_x: 0.2,
      rect_y: 0,
      rect_width: 0.8,
      rect_height: 0.8,
    })
  })
})

describe('account reading progress', () => {
  it('keeps resume points separate between users', () => {
    const storage = new Map<string, string>()
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
    })
    const progress = {
      noteId: 'note-1',
      title: 'Chapter notes',
      pageNumber: 4,
      updatedAt: '2025-01-01T00:00:00.000Z',
    }

    saveReadingProgress('student-a', progress)

    expect(getReadingProgress('student-a')).toEqual([progress])
    expect(getReadingProgress('student-b')).toEqual([])
  })
})

describe('demo persistence', () => {
  it('returns a separate initial database copy', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => null,
      setItem: () => undefined,
    })
    const database = loadDemoDb()
    database.profiles.length = 0
    expect(INITIAL_DEMO_DB.profiles).not.toHaveLength(0)
  })

  it('allows or blocks downloads from the note setting', () => {
    expect(canDownloadNote({ allow_download: true })).toBe(true)
    expect(canDownloadNote({ allow_download: false })).toBe(false)
  })

  it('removes chapters and notes when deleting a demo subject', () => {
    const storage = new Map<string, string>()
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
    })

    const database = loadDemoDb()
    removeDemoSubject(database, 'sub-os')
    expect(database.subjects.some((subject) => subject.id === 'sub-os')).toBe(false)
    expect(database.chapters.some((chapter) => chapter.subject_id === 'sub-os')).toBe(false)
    expect(database.notes.some((note) => note.subject_id === 'sub-os')).toBe(false)
  })

  it('removes notes when deleting a demo chapter', () => {
    const storage = new Map<string, string>()
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
    })

    const database = loadDemoDb()
    removeDemoChapter(database, 'ch-os-1')
    expect(database.chapters.some((chapter) => chapter.id === 'ch-os-1')).toBe(false)
    expect(database.notes.some((note) => note.chapter_id === 'ch-os-1')).toBe(false)
  })

  it('reports storage write failures instead of claiming a save succeeded', () => {
    vi.stubGlobal('localStorage', {
      setItem: () => {
        throw new Error('quota exceeded')
      },
    })
    expect(() => saveDemoDb(INITIAL_DEMO_DB)).toThrow('Could not save demo data')
  })
})
