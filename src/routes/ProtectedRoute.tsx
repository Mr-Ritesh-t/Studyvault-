import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import type { UserRole } from '@/types'
import { Loader2 } from 'lucide-react'
import { getRoleHomePath } from '@/utils/homeRoute'

interface ProtectedRouteProps {
  allowedRole: UserRole
}

export function ProtectedRoute({ allowedRole }: ProtectedRouteProps) {
  const { user, isLoading } = useAuth()
  const location = useLocation()

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-[#2563EB]" />
          <p className="text-sm text-[#737373]">Loading StudyVault...</p>
        </div>
      </div>
    )
  }

  if (!user?.is_active) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  if (user.role !== allowedRole) {
    return <Navigate to={getRoleHomePath(user.role)} replace />
  }

  return <Outlet />
}
