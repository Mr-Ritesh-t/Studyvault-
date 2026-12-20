import { AlertTriangle } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'

export function DemoBanner() {
  const { isConfigured, authError } = useAuth()
  if (isConfigured && !authError) return null

  return (
    <div
      role={authError ? 'alert' : undefined}
      className="flex items-center gap-2 border-b border-amber-200 bg-amber-50 px-4 py-1.5 text-xs text-amber-800"
    >
      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
      <span className="truncate">
        {authError ? (
          <><strong>Demo session could not be restored:</strong> {authError}</>
        ) : (
          <><strong>Demo mode:</strong> Data is saved only in this browser. Configure <code className="rounded border border-amber-200 bg-white px-1">VITE_SUPABASE_URL</code> and <code className="rounded border border-amber-200 bg-white px-1">VITE_SUPABASE_ANON_KEY</code> to share it across devices.</>
        )}
      </span>
    </div>
  )
}
