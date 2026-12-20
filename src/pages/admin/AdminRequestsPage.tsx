import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { MessageSquare } from 'lucide-react'
import { toast } from 'sonner'
import { fetchNoteRequests, updateNoteRequestStatus } from '@/services/studyVaultService'
import type { RequestStatus } from '@/types'
import { EmptyState } from '@/components/shared/EmptyState'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn, formatDate, REQUEST_STATUS_META } from '@/utils'

export function AdminRequestsPage() {
  const queryClient = useQueryClient()
  const [responses, setResponses] = useState<Record<string, string>>({})

  const { data: requests = [] } = useQuery({
    queryKey: ['requests', 'all'],
    queryFn: () => fetchNoteRequests(),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, status, student_id, title }: { id: string; status: RequestStatus; student_id: string; title: string }) =>
      updateNoteRequestStatus(id, {
        status,
        admin_response: responses[id] ?? undefined,
        student_id,
        title,
      }),
    onSuccess: (result) => {
      if (result.notificationError) {
        toast.warning(`Request updated, but the student notification failed: ${result.notificationError}`)
      } else {
        toast.success('Request updated & student notified')
      }
      queryClient.invalidateQueries({ queryKey: ['requests'] })
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] })
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
    },
    onError: (e: Error) => toast.error(e.message),
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#171717]">Note Requests</h1>
        <p className="text-sm text-[#737373]">Review student requests, respond, and mark completed notes.</p>
      </div>

      {requests.length === 0 ? (
        <EmptyState
          icon={MessageSquare}
          title="No student requests yet"
          description="Incoming note requests from students will appear here."
        />
      ) : (
        <div className="space-y-4">
          {requests.map((req) => {
            const meta = REQUEST_STATUS_META[req.status]
            return (
              <Card key={req.id} className="p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-semibold text-[#171717]">{req.requested_title}</h3>
                    <p className="text-xs text-[#737373]">
                      {req.student?.full_name ?? 'Student'} ({req.student?.email}) • {req.subject?.name} •{' '}
                      {req.chapter?.title ?? req.custom_chapter ?? 'General'} • {formatDate(req.created_at)}
                    </p>
                  </div>
                  <span className={cn('rounded-full border px-2.5 py-0.5 text-xs font-semibold', meta.className)}>
                    {meta.label}
                  </span>
                </div>

                {req.description && <p className="text-sm text-[#737373]">{req.description}</p>}

                <Input
                  value={responses[req.id] ?? req.admin_response ?? ''}
                  onChange={(e) => setResponses((prev) => ({ ...prev, [req.id]: e.target.value }))}
                />

                <div className="flex flex-wrap gap-2">
                  {(['under_review', 'approved', 'rejected', 'completed'] as RequestStatus[]).map((st) => (
                    <Button
                      key={st}
                      size="sm"
                      variant={st === 'completed' ? 'default' : st === 'rejected' ? 'destructive' : 'outline'}
                      onClick={() =>
                        updateMutation.mutate({
                          id: req.id,
                          status: st,
                          student_id: req.user_id,
                          title: req.requested_title,
                        })
                      }
                    >
                      Mark {REQUEST_STATUS_META[st].label}
                    </Button>
                  ))}
                </div>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
