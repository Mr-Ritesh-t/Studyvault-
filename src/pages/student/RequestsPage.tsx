import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Clock, FilePlus2, Loader2, Send } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '@/contexts/AuthContext'
import { noteRequestSchema, type NoteRequestInput } from '@/schemas'
import { createNoteRequest, fetchChapters, fetchNoteRequests, fetchSubjects } from '@/services/studyVaultService'
import { EmptyState } from '@/components/shared/EmptyState'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { cn, formatDate, REQUEST_STATUS_META } from '@/utils'

export function RequestsPage() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [filter, setFilter] = useState<'all' | 'pending' | 'completed'>('all')

  const { data: subjects = [] } = useQuery({
    queryKey: ['subjects', 'published'],
    queryFn: () => fetchSubjects(true),
  })

  const { data: requests = [], isLoading } = useQuery({
    queryKey: ['requests', user?.id],
    queryFn: () => fetchNoteRequests(user!.id),
    enabled: Boolean(user?.id),
  })

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm<NoteRequestInput>({
    resolver: zodResolver(noteRequestSchema),
    defaultValues: { subject_id: '', chapter_id: '', custom_chapter: '', requested_title: '', description: '' },
  })

  const selectedSubjectId = watch('subject_id')

  const { data: chapters = [] } = useQuery({
    queryKey: ['chapters', selectedSubjectId, 'published'],
    queryFn: () => fetchChapters(selectedSubjectId, true),
    enabled: Boolean(selectedSubjectId),
  })

  const createMutation = useMutation({
    mutationFn: (values: NoteRequestInput) =>
      createNoteRequest({
        user_id: user!.id,
        subject_id: values.subject_id,
        chapter_id: values.chapter_id || null,
        custom_chapter: values.custom_chapter?.trim() || null,
        requested_title: values.requested_title.trim(),
        description: values.description.trim(),
      }),
    onSuccess: () => {
      toast.success('Note request submitted! You’ll be notified when it’s ready.')
      reset()
      queryClient.invalidateQueries({ queryKey: ['requests'] })
    },
    onError: (err: Error) => toast.error(err.message),
  })

  const filtered = requests.filter((r) => {
    if (filter === 'pending') return r.status === 'pending' || r.status === 'under_review' || r.status === 'approved'
    if (filter === 'completed') return r.status === 'completed'
    return true
  })

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      {/* Request Form */}
      <div className="lg:col-span-2">
        <Card className="p-5">
          <div className="mb-4 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F3F7F4] text-[#15803D]">
              <FilePlus2 className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-[#171717]">Request a Note</h1>
              <p className="text-xs text-[#737373]">Can’t find a note? Ask and we’ll upload it.</p>
            </div>
          </div>

          <form onSubmit={handleSubmit((v) => createMutation.mutate(v))} className="space-y-3.5">
            <div className="space-y-1">
              <label className="text-xs font-medium text-[#171717]">Subject *</label>
              <select
                {...register('subject_id')}
                className="flex h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm focus:border-[#15803D] focus:outline-none"
              >
                <option value="">Select subject</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
              {errors.subject_id && <p className="text-xs text-[#DC2626]">{errors.subject_id.message}</p>}
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-[#171717]">Existing Chapter (Optional)</label>
              <select
                {...register('chapter_id')}
                disabled={!selectedSubjectId}
                className="flex h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm focus:border-[#15803D] focus:outline-none disabled:opacity-60"
              >
                <option value="">Select chapter or type custom below</option>
                {chapters.map((c) => (
                  <option key={c.id} value={c.id}>Ch {c.chapter_number}: {c.title}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-[#171717]">Custom Chapter / Topic</label>
              <Input {...register('custom_chapter')} placeholder="e.g. Deadlocks" />
              {errors.custom_chapter && <p className="text-xs text-[#DC2626]">{errors.custom_chapter.message}</p>}
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-[#171717]">Requested Note Title *</label>
              <Input {...register('requested_title')} placeholder="e.g. Banker’s Algorithm Solved Examples" />
              {errors.requested_title && <p className="text-xs text-[#DC2626]">{errors.requested_title.message}</p>}
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-[#171717]">Additional Details</label>
              <Textarea {...register('description')} placeholder="Tell us what topics or examples you need..." />
            </div>

            <Button type="submit" className="w-full" disabled={createMutation.isPending}>
              {createMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              Submit Request
            </Button>
          </form>
        </Card>
      </div>

      {/* My Requests List */}
      <div className="space-y-4 lg:col-span-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-[#171717]">My Requests</h2>
          <div className="flex gap-1.5 rounded-lg border border-[#E5E7EB] bg-white p-1">
            {(['all', 'pending', 'completed'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setFilter(tab)}
                className={cn(
                  'rounded-md px-3 py-1 text-xs font-medium capitalize transition-colors',
                  filter === tab ? 'bg-[#15803D] text-white' : 'text-[#737373] hover:text-[#171717]'
                )}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {isLoading ? (
          <Card className="p-8 text-center text-sm text-[#737373]">Loading your requests...</Card>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Clock}
            title="No requests yet"
            description="Submit a request on the left whenever you need notes for a specific chapter or topic."
          />
        ) : (
          <div className="space-y-3">
            {filtered.map((req) => {
              const meta = REQUEST_STATUS_META[req.status]
              return (
                <Card key={req.id} className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-[#171717]">{req.requested_title}</h3>
                      <p className="mt-0.5 text-xs text-[#737373]">
                        {req.subject?.name} • {req.chapter?.title ?? req.custom_chapter ?? 'General'} • {formatDate(req.created_at)}
                      </p>
                    </div>
                    <span className={cn('shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold', meta.className)}>
                      {meta.label}
                    </span>
                  </div>
                  {req.description && (
                    <p className="mt-2 text-xs text-[#737373]">{req.description}</p>
                  )}
                  {req.admin_response && (
                    <div className="mt-3 rounded-lg bg-[#F3F7F4] p-2.5 text-xs text-[#166534]">
                      <strong>Admin Response:</strong> {req.admin_response}
                    </div>
                  )}
                </Card>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
