import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ChevronRight, HelpCircle, MessageSquare } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { fetchDoubts } from '@/services/doubtService'
import type { DoubtStatus } from '@/types'
import { EmptyState } from '@/components/shared/EmptyState'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { cn, DOUBT_STATUS_META, formatDate } from '@/utils'

const FILTERS: Array<{ value: DoubtStatus | 'all'; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'answered', label: 'Answered' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'reopened', label: 'Reopened' },
]

export function MyDoubtsPage() {
  const { user } = useAuth()
  const [statusFilter, setStatusFilter] = useState<DoubtStatus | 'all'>('all')

  const { data: doubts = [], isLoading } = useQuery({
    queryKey: ['doubts', 'student', user?.id, statusFilter],
    queryFn: () => fetchDoubts({ userId: user!.id, status: statusFilter }),
    enabled: Boolean(user?.id),
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#171717]">My Doubts</h1>
        <p className="text-sm text-[#737373]">
          Questions you asked from PDF notes — answered manually by the StudyVault administrator.
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5 rounded-xl border border-[#E5E7EB] bg-white p-1.5 w-fit">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            onClick={() => setStatusFilter(f.value)}
            className={cn(
              'rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
              statusFilter === f.value
                ? 'bg-[#2563EB] text-white'
                : 'text-[#737373] hover:bg-[#EFF6FF] hover:text-[#171717]'
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-24" />)}
        </div>
      ) : doubts.length === 0 ? (
        <EmptyState
          icon={HelpCircle}
          title="No doubts found"
          description="Open any PDF note and click 'Ask a Doubt' to send a question directly to the admin."
        />
      ) : (
        <div className="space-y-3">
          {doubts.map((doubt) => {
            const meta = DOUBT_STATUS_META[doubt.status]
            return (
              <Link key={doubt.id} to={`/student/doubts/${doubt.id}`}>
                <Card className="flex items-start gap-4 p-4 transition-all hover:border-[#2563EB]/40 hover:shadow-card">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB]">
                    <MessageSquare className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="truncate text-sm font-semibold text-[#171717]">
                        {doubt.question}
                      </h3>
                      <span className={cn('shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold', meta.className)}>
                        {meta.label}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-xs text-[#737373]">
                      {doubt.note?.title ?? 'PDF Note'} • Page {doubt.page_number} • {doubt.subject?.name} • {formatDate(doubt.created_at)}
                    </p>
                    {doubt.selected_text && (
                      <p className="mt-2 truncate rounded-md bg-[#EFF6FF] px-2.5 py-1 text-xs italic text-[#1D4ED8]">
                        “{doubt.selected_text}”
                      </p>
                    )}
                  </div>
                  <ChevronRight className="mt-2 h-4 w-4 shrink-0 text-[#737373]" />
                </Card>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
