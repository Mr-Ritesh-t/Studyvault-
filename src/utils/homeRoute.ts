import type { UserRole } from '@/types'

export function getRoleHomePath(role: UserRole): string {
  return role === 'admin' ? '/admin/all-subjects' : '/student/subjects'
}

export function getPostLoginPath(role: UserRole, from: unknown): string {
  if (!from || typeof from !== 'object' || !('pathname' in from)) return getRoleHomePath(role)

  const destination = from as { pathname?: unknown; search?: unknown; hash?: unknown }
  if (typeof destination.pathname !== 'string') return getRoleHomePath(role)
  const isSharedNote = /^\/shared\/notes\/[^/]+$/.test(destination.pathname)
  const isRoleRoute = destination.pathname.startsWith(`/${role}/`)
  if (!isSharedNote && !isRoleRoute) return getRoleHomePath(role)

  const search = typeof destination.search === 'string' ? destination.search : ''
  const hash = typeof destination.hash === 'string' ? destination.hash : ''
  return `${destination.pathname}${search}${hash}`
}
