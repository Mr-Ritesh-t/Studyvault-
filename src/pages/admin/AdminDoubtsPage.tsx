import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  ExternalLink,
  HelpCircle,
  Loader2,
  Paperclip,
  Search,
  Send,
} from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '@/contexts/AuthContext'
import {
  fetchDoubtMessages,
  fetchDoubts,
  getAttachmentSignedUrl,
  sendDoubtMessage,
  updateDoubtStatus,
} from '@/services/doubtService'
import type { Doubt, DoubtStatus } from '@/types'
import { EmptyState } from '@/components/shared/EmptyState'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { cn, DOUBT_STATUS_META, formatDate, formatRelativeTime } from '@/utils'

const FILTERS: Array<{ value: DoubtStatus | 'all'; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'answered', label: 'Answered' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'reopened', label: 'Reopened' },
]

export function AdminDoubtsPage() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [statusFilter, setStatusFilter] = useState<DoubtStatus | 'all'>('all')
  const [search, setSearch] = useState('')
  const [selectedDoubt, setSelectedDoubt] = useState<Doubt | null>(null)
  const [answer, setAnswer] = useState('')
  const [attachment, setAttachment] = useState<File | null>(null)

  const { data: doubts = [] } = useQuery({
    queryKey: ['doubts', 'admin', statusFilter],
    queryFn: () => fetchDoubts({ status: statusFilter }),
  })

  const { data: messages = [] } = useQuery({
    queryKey: ['doubt-messages', selectedDoubt?.id],
    queryFn: () => fetchDoubtMessages(selectedDoubt!.id),
    enabled: Boolean(selectedDoubt?.id),
  })

  const sendMutation = useMutation({
    mutationFn: () =>
      sendDoubtMessage({
        doubt_id: selectedDoubt!.id,
        sender_id: user!.id,
        sender_role: 'admin',
        message: answer.trim(),
        attachment,
        notify_student_id: selectedDoubt!.user_id,
        note_title: selectedDoubt!.note?.title,
      }),
    onSuccess: (result) => {
      setAnswer('')
      setAttachment(null)
      toast.success('Manual answer sent')
      if (result.warning) toast.warning(result.warning)
      queryClient.invalidateQueries({ queryKey: ['doubt-messages', selectedDoubt?.id] })
      queryClient.invalidateQueries({ queryKey: ['doubts'] })
    },
    onError: (e: Error) => toast.error(e.message),
  })

  const statusMutation = useMutation({
    mutationFn: ({ id, status, studentId, noteTitle }: { id: string; status: DoubtStatus; studentId: string; noteTitle?: string }) =>
      updateDoubtStatus(id, status, studentId, noteTitle),
    onSuccess: (result, vars) => {
      if (result.notificationError) {
        toast.warning(`Status updated, but the student notification failed: ${result.notificationError}`)
      } else {
        toast.success('Status updated & student notified')
      }
      if (selectedDoubt?.id === vars.id) {
        setSelectedDoubt({ ...selectedDoubt, status: vars.status })
      }
      queryClient.invalidateQueries({ queryKey: ['doubts'] })
    },
    onError: (e: Error) => toast.error(e.message),
  })

  const filtered = doubts.filter((d) => {
    const q = search.trim().toLowerCase()
    if (!q) return true
    return (
      d.question.toLowerCase().includes(q) ||
      (d.student?.full_name ?? '').toLowerCase().includes(q) ||
      (d.student?.email ?? '').toLowerCase().includes(q) ||
      (d.note?.title ?? '').toLowerCase().includes(q)
    )
  })

  const openAttachment = async (path: string) => {
    const url = await getAttachmentSignedUrl(path)
    if (url) window.open(url, '_blank', 'noopener,noreferrer')
    else toast.error('Could not open attachment.')
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#171717]">Doubt Management</h1>
        <p className="text-sm text-[#737373]">
          Review student doubts from PDF notes and send manual answers (no AI).
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5 rounded-xl border border-[#E5E7EB] bg-white p-1">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              onClick={() => setStatusFilter(f.value)}
              className={cn(
                'rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
                statusFilter === f.value ? 'bg-[#2563EB] text-white' : 'text-[#737373] hover:bg-[#EFF6FF]'
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#737373]" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-9 pl-9 bg-white"
          />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Doubts List */}
        <div className="space-y-2.5 lg:col-span-2">
          {filtered.length === 0 ? (
            <EmptyState
              icon={HelpCircle}
              title="No doubts matching filter"
              description="Student questions from PDF notes will appear here."
            />
          ) : (
            filtered.map((d) => {
              const meta = DOUBT_STATUS_META[d.status]
              const isSelected = selectedDoubt?.id === d.id
              return (
                <Card
                  key={d.id}
                  onClick={() => setSelectedDoubt(d)}
                  className={cn(
                    'cursor-pointer p-4 transition-all',
                    isSelected ? 'border-[#2563EB] ring-1 ring-[#2563EB]/30 bg-[#EFF6FF]/40' : 'hover:border-[#2563EB]/40'
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="line-clamp-2 text-sm font-semibold text-[#171717]">{d.question}</p>
                    <span className={cn('shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold', meta.className)}>
                      {meta.label}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-[#737373]">
                    {d.student?.full_name ?? 'Student'} • Page {d.page_number} • {formatDate(d.created_at)}
                  </p>
                  <p className="truncate text-[11px] text-[#2563EB]">{d.note?.title}</p>
                </Card>
              )
            })
          )}
        </div>

        {/* Answer Editor & Conversation */}
        <div className="lg:col-span-3">
          {!selectedDoubt ? (
            <Card className="flex h-full min-h-[300px] items-center justify-center p-8 text-center">
              <div>
                <HelpCircle className="mx-auto h-10 w-10 text-[#737373]" />
                <p className="mt-3 text-sm font-medium text-[#171717]">Select a doubt to view &amp; answer</p>
              </div>
            </Card>
          ) : (
            <Card className="p-5 space-y-4">
              <div className="border-b border-[#E5E7EB] pb-4 space-y-2">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-medium text-[#2563EB]">
                      {selectedDoubt.note?.title} • Page {selectedDoubt.page_number}
                    </p>
                    <h2 className="mt-0.5 text-base font-bold text-[#171717]">{selectedDoubt.question}</h2>
                    <p className="text-xs text-[#737373]">
                      {selectedDoubt.student?.full_name} ({selectedDoubt.student?.email})
                    </p>
                  </div>
                  <Button size="sm" variant="outline" asChild>
                    <Link
                      to={`/admin/notes/${selectedDoubt.note_id}?page=${selectedDoubt.annotation?.page_number ?? selectedDoubt.page_number}${selectedDoubt.annotation?.id ? `&annotation=${encodeURIComponent(selectedDoubt.annotation.id)}` : ''}`}
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      {selectedDoubt.annotation ? 'Review marked PDF' : 'Open PDF'}
                    </Link>
                  </Button>
                </div>

                {selectedDoubt.annotation && (
                  <p className="rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-xs text-sky-900">
                    The student marked a {selectedDoubt.annotation.annotation_type.replace('_', ' ')} on page {selectedDoubt.annotation.page_number}.
                    Open the PDF to see the marked area highlighted.
                  </p>
                )}

                {selectedDoubt.selected_text && (
                  <div className="rounded-lg bg-[#EFF6FF] p-2.5 text-xs italic text-[#1D4ED8]">
                    “{selectedDoubt.selected_text}”
                  </div>
                )}

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {(['pending', 'in_progress', 'answered', 'resolved', 'reopened'] as DoubtStatus[]).map((st) => (
                    <button
                      key={st}
                      onClick={() =>
                        statusMutation.mutate({
                          id: selectedDoubt.id,
                          status: st,
                          studentId: selectedDoubt.user_id,
                          noteTitle: selectedDoubt.note?.title,
                        })
                      }
                      className={cn(
                        'rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors',
                        selectedDoubt.status === st
                          ? DOUBT_STATUS_META[st].className
                          : 'border-[#E5E7EB] bg-white text-[#737373] hover:bg-[#FAFAFA]'
                      )}
                    >
                      {DOUBT_STATUS_META[st].label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Conversation history */}
              <div className="max-h-72 space-y-2.5 overflow-y-auto pr-1">
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={cn(
                      'rounded-xl border p-3',
                      m.sender_role === 'admin'
                        ? 'border-blue-200 bg-[#EFF6FF]'
                        : 'border-[#E5E7EB] bg-white'
                    )}
                  >
                    <div className="mb-1 flex items-center justify-between text-[11px]">
                      <span className={cn('font-semibold', m.sender_role === 'admin' ? 'text-[#2563EB]' : 'text-[#171717]')}>
                        {m.sender_role === 'admin' ? 'Admin (You)' : selectedDoubt.student?.full_name ?? 'Student'}
                      </span>
                      <span className="text-[#737373]">{formatRelativeTime(m.created_at)}</span>
                    </div>
                    <p className="whitespace-pre-wrap text-sm text-[#171717]">{m.message}</p>
                    {m.attachment_path && (
                      <button
                        onClick={() => openAttachment(m.attachment_path!)}
                        className="mt-2 inline-flex items-center gap-1 rounded border border-blue-200 bg-white px-2 py-1 text-xs font-medium text-[#2563EB]"
                      >
                        <Paperclip className="h-3 w-3" /> {m.attachment_name ?? 'Attachment'}
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {/* Manual answer form */}
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  if (!answer.trim()) return toast.error('Please write your answer first.')
                  sendMutation.mutate()
                }}
                className="space-y-3 border-t border-[#E5E7EB] pt-4"
              >
                <Textarea
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-medium text-[#171717] hover:bg-[#EFF6FF]">
                    <Paperclip className="h-3.5 w-3.5 text-[#2563EB]" />
                    {attachment ? attachment.name : 'Attach image/PDF'}
                    <input
                      type="file"
                      className="hidden"
                      accept=".pdf,.jpg,.jpeg,.png,.webp"
                      onChange={(e) => setAttachment(e.target.files?.[0] ?? null)}
                    />
                  </label>
                  <Button type="submit" disabled={sendMutation.isPending}>
                    {sendMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                    Send Answer
                  </Button>
                </div>
              </form>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
