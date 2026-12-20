import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Paperclip,
  RotateCcw,
  Send,
} from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '@/contexts/AuthContext'
import {
  fetchDoubtById,
  fetchDoubtMessages,
  getAttachmentSignedUrl,
  sendDoubtMessage,
  updateDoubtStatus,
} from '@/services/doubtService'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Skeleton } from '@/components/ui/skeleton'
import { cn, DOUBT_STATUS_META, formatRelativeTime } from '@/utils'

export function DoubtConversationPage() {
  const { doubtId } = useParams<{ doubtId: string }>()
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [reply, setReply] = useState('')

  const { data: doubt, isLoading } = useQuery({
    queryKey: ['doubt', doubtId],
    queryFn: () => fetchDoubtById(doubtId!),
    enabled: Boolean(doubtId),
  })

  const { data: messages = [] } = useQuery({
    queryKey: ['doubt-messages', doubtId],
    queryFn: () => fetchDoubtMessages(doubtId!),
    enabled: Boolean(doubtId),
  })

  const sendMutation = useMutation({
    mutationFn: () =>
      sendDoubtMessage({
        doubt_id: doubtId!,
        sender_id: user!.id,
        sender_role: 'student',
        message: reply.trim(),
      }),
    onSuccess: () => {
      setReply('')
      toast.success('Follow-up message sent')
      queryClient.invalidateQueries({ queryKey: ['doubt-messages', doubtId] })
    },
    onError: (e: Error) => toast.error(e.message),
  })

  const statusMutation = useMutation({
    mutationFn: (status: 'resolved' | 'reopened') => updateDoubtStatus(doubtId!, status),
    onSuccess: (_d, status) => {
      toast.success(status === 'resolved' ? 'Doubt marked as resolved' : 'Doubt reopened')
      queryClient.invalidateQueries({ queryKey: ['doubt', doubtId] })
      queryClient.invalidateQueries({ queryKey: ['doubts'] })
    },
    onError: (e: Error) => toast.error(e.message),
  })

  const openAttachment = async (path: string) => {
    const url = await getAttachmentSignedUrl(path)
    if (url) window.open(url, '_blank', 'noopener,noreferrer')
    else toast.error('Could not open attachment.')
  }

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24" />
        <Skeleton className="h-64" />
      </div>
    )
  }

  if (!doubt) {
    return (
      <Card className="p-8 text-center">
        <p className="text-sm text-[#737373]">Doubt not found.</p>
        <Button asChild className="mt-4" size="sm">
          <Link to="/student/doubts">Back to My Doubts</Link>
        </Button>
      </Card>
    )
  }

  const meta = DOUBT_STATUS_META[doubt.status]

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link
        to="/student/doubts"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#737373] hover:text-[#15803D]"
      >
        <ArrowLeft className="h-4 w-4" /> Back to My Doubts
      </Link>

      <Card className="p-5 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-[#15803D]">
              {doubt.subject?.name} • {doubt.chapter?.title} • Page {doubt.page_number}
            </p>
            <h1 className="mt-1 text-lg font-bold text-[#171717]">{doubt.question}</h1>
          </div>
          <span className={cn('rounded-full border px-2.5 py-0.5 text-xs font-semibold', meta.className)}>
            {meta.label}
          </span>
        </div>

        {doubt.selected_text && (
          <div className="rounded-lg border border-emerald-200 bg-[#F3F7F4] p-3 text-xs italic text-[#166534]">
            <strong>Highlighted text:</strong> “{doubt.selected_text}”
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <Button size="sm" variant="outline" asChild>
            <Link to={`/student/notes/${doubt.note_id}?page=${doubt.page_number}`}>
              <ExternalLink className="h-3.5 w-3.5" /> Open PDF (Page {doubt.page_number})
            </Link>
          </Button>
          {doubt.status !== 'resolved' ? (
            <Button size="sm" onClick={() => statusMutation.mutate('resolved')}>
              <CheckCircle2 className="h-3.5 w-3.5" /> Mark Resolved
            </Button>
          ) : (
            <Button size="sm" variant="outline" onClick={() => statusMutation.mutate('reopened')}>
              <RotateCcw className="h-3.5 w-3.5" /> Reopen Doubt
            </Button>
          )}
        </div>
      </Card>

      {/* Conversation */}
      <div className="space-y-3">
        {messages.map((msg) => {
          const isAdmin = msg.sender_role === 'admin'
          return (
            <Card
              key={msg.id}
              className={cn(
                'p-4',
                isAdmin ? 'border-emerald-200 bg-[#F3F7F4]/70' : 'bg-white'
              )}
            >
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className={cn('text-xs font-semibold', isAdmin ? 'text-[#15803D]' : 'text-[#171717]')}>
                  {isAdmin ? 'StudyVault Admin' : 'You'}
                </span>
                <span className="text-[11px] text-[#737373]">{formatRelativeTime(msg.created_at)}</span>
              </div>
              <p className="whitespace-pre-wrap text-sm text-[#171717]">{msg.message}</p>
              {msg.attachment_path && (
                <button
                  onClick={() => openAttachment(msg.attachment_path!)}
                  className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-white px-3 py-1.5 text-xs font-medium text-[#15803D] hover:bg-[#E5EFE8]"
                >
                  <Paperclip className="h-3.5 w-3.5" /> {msg.attachment_name ?? 'View Attachment'}
                </button>
              )}
            </Card>
          )
        })}
      </div>

      {/* Follow-up Input */}
      <Card className="p-4">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (!reply.trim()) return
            sendMutation.mutate()
          }}
          className="space-y-3"
        >
          <Textarea
            value={reply}
            onChange={(e) => setReply(e.target.value)}
            placeholder="Write a follow-up question for the admin..."
          />
          <div className="flex justify-end">
            <Button type="submit" disabled={sendMutation.isPending || !reply.trim()}>
              {sendMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              Send Follow-up
            </Button>
          </div>
        </form>
      </Card>
    </div>
  )
}
