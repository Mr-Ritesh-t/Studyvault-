import { CheckCircle2, Database, ShieldCheck } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'

export function AdminSettingsPage() {
  const { isConfigured } = useAuth()

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#171717]">Settings</h1>
        <p className="text-sm text-[#737373]">Backend connection status and security configuration.</p>
      </div>

      <Card className="p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F3F7F4] text-[#15803D]">
              <Database className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-[#171717]">Supabase Backend</h2>
              <p className="text-xs text-[#737373]">Authentication, PostgreSQL, Storage &amp; RLS</p>
            </div>
          </div>
          <Badge variant={isConfigured ? 'success' : 'warning'}>
            {isConfigured ? 'Connected' : 'Not Configured'}
          </Badge>
        </div>

        <div className="rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] p-4 text-xs text-[#737373] space-y-2">
          <p className="font-semibold text-[#171717]">To connect your live Supabase project:</p>
          <ol className="list-decimal space-y-1 pl-4">
            <li>Copy <code className="rounded bg-white px-1 border">.env.example</code> to <code className="rounded bg-white px-1 border">.env</code> and fill in <code className="rounded bg-white px-1 border">VITE_SUPABASE_URL</code> and <code className="rounded bg-white px-1 border">VITE_SUPABASE_ANON_KEY</code>.</li>
            <li>Run <code className="rounded bg-white px-1 border">supabase/migrations/001_initial_schema.sql</code> in the Supabase SQL Editor.</li>
            <li>Promote your account to admin using SQL: <code className="rounded bg-white px-1 border">update public.profiles set role = 'admin' where email = 'you@example.com';</code></li>
          </ol>
        </div>
      </Card>

      <Card className="p-6 space-y-3">
        <div className="flex items-center gap-2 text-base font-semibold text-[#171717]">
          <ShieldCheck className="h-5 w-5 text-[#15803D]" /> Security Checklist
        </div>
        {[
          'Public registration always assigns the student role server-side.',
          'Row Level Security enabled on all 7 PostgreSQL tables.',
          'Private Supabase Storage bucket uses short-lived signed URLs.',
          'No service_role keys exposed in frontend environment variables.',
        ].map((item) => (
          <div key={item} className="flex items-center gap-2 text-sm text-[#737373]">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#16A34A]" />
            {item}
          </div>
        ))}
      </Card>
    </div>
  )
}
