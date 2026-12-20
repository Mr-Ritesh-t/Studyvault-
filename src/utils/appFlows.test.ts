import { afterEach, describe, expect, it, vi } from 'vitest'
import { getRoleHomePath } from '@/utils/homeRoute'
import { getPinchZoom } from '@/utils/pdfZoom'
import { INITIAL_DEMO_DB, loadDemoDb, saveDemoDb } from '@/services/demoStore'

afterEach(() => vi.unstubAllGlobals())

describe('app entry routes', () => {
  it('opens admins and students on their subject lists', () => {
    expect(getRoleHomePath('admin')).toBe('/admin/all-subjects')
    expect(getRoleHomePath('student')).toBe('/student/subjects')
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

  it('reports storage write failures instead of claiming a save succeeded', () => {
    vi.stubGlobal('localStorage', {
      setItem: () => {
        throw new Error('quota exceeded')
      },
    })
    expect(() => saveDemoDb(INITIAL_DEMO_DB)).toThrow('Could not save demo data')
  })
})
