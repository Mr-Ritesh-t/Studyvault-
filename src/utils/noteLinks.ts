export function getNoteShareUrl(
  noteId: string,
  page: number,
  native: boolean,
  origin: string
): string {
  const path = `/notes/${encodeURIComponent(noteId)}?page=${page}`
  return native
    ? `app.studyvault.notes://reader${path}`
    : `${origin}/shared${path}`
}

export function parseNativeNoteUrl(url: string): string | null {
  try {
    const deepLink = new URL(url)
    if (deepLink.protocol !== 'app.studyvault.notes:' || deepLink.hostname !== 'reader') return null
    const match = deepLink.pathname.match(/^\/notes\/([^/]+)$/)
    if (!match) return null
    const noteId = decodeURIComponent(match[1])
    return noteId ? `/shared/notes/${encodeURIComponent(noteId)}${deepLink.search}` : null
  } catch {
    return null
  }
}
