import { AlertTriangle } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'

export function DemoBanner() {
  const { isConfigured } = useAuth()
  if (isConfigured) return null

  return (
    <div className="flex items-center gap-2 border-b border-amber-200 bg-amber-50 px-4 py-1.5 text-xs text-amber-800">
      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
      <span className="truncate">
        <strong>Supabase not configured:</strong> Add <code className="rounded bg-white px-1 border border-amber-200">VITE_SUPABASE_URL</code> and <code className="rounded bg-white px-1 border border-amber-200">VITE_SUPABASE_ANON_KEY</code> to <code className="rounded bg-white px-1 border border-amber-200">.env</code>.
      </span>
    </div>
  )
}
