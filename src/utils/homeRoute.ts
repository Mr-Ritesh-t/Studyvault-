import type { UserRole } from '@/types'

export function getRoleHomePath(role: UserRole): string {
  return role === 'admin' ? '/admin/all-subjects' : '/student/subjects'
}
