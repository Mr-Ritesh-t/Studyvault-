import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { BookOpen, ChevronRight, Plus, X } from 'lucide-react'
import { toast } from 'sonner'
import { createSubject, fetchSubjects } from '@/services/studyVaultService'
import { SUBJECT_ICON_OPTIONS, SubjectIcon } from '@/components/shared/SubjectIcon'
import { EmptyState } from '@/components/shared/EmptyState'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Skeleton } from '@/components/ui/skeleton'

export function AdminAllSubjectsPage() {
  const queryClient = useQueryClient()
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [icon, setIcon] = useState('BookOpen')

  const { data: subjects = [], isLoading } = useQuery({
    queryKey: ['subjects', 'all'],
    queryFn: () => fetchSubjects(false),
  })

  const createMutation = useMutation({
    mutationFn: () =>
      createSubject({
        name: name.trim(),
        description: description.trim(),
        icon,
        is_published: true,
      }),
    onSuccess: () => {
      toast.success('Subject added!')
      setName('')
      setDescription('')
      setIcon('BookOpen')
      setOpen(false)
      queryClient.invalidateQueries({ queryKey: ['subjects'] })
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] })
    },
    onError: (e: Error) => toast.error(e.message),
  })

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#171717]">All Subjects</h1>
          <p className="text-sm text-[#737373]">Tap a subject to view or add chapters and notes.</p>
        </div>
        <Button size="sm" onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4" /> Add Subject
        </Button>
      </div>

      {isLoading ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-24" />)}
        </div>
      ) : subjects.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No subjects yet"
          description="Add your first subject to start organizing chapters and notes."
          actionLabel="Add Subject"
          onAction={() => setOpen(true)}
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {subjects.map((sub) => (
            <Link key={sub.id} to={`/admin/subjects/${sub.id}`}>
              <Card className="flex items-center gap-3.5 p-4 transition-all hover:border-[#2563EB]/40 hover:shadow-card">
                <SubjectIcon name={sub.icon} />
                <div className="min-w-0 flex-1">
                  <h2 className="truncate text-sm font-semibold text-[#171717]">{sub.name}</h2>
                  <p className="mt-0.5 text-xs text-[#737373]">
                    {sub.note_count ?? 0} {sub.note_count === 1 ? 'Note' : 'Notes'}
                  </p>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-[#737373]" />
              </Card>
            </Link>
          ))}
        </div>
      )}

      {/* Simple Add Subject Popup */}
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
          <Card className="w-full max-w-md p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#171717]">Add Subject</h2>
              <button onClick={() => setOpen(false)} className="rounded p-1 text-[#737373] hover:bg-[#EFF6FF]">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (!name.trim()) return toast.error('Subject name is required')
                createMutation.mutate()
              }}
              className="space-y-3"
            >
              <div className="space-y-1">
                <label className="text-xs font-medium text-[#171717]">Subject Name *</label>
                <Input value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-[#171717]">Description</label>
                <Textarea value={description} onChange={(e) => setDescription(e.target.value)} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-[#171717]">Icon</label>
                <select
                  value={icon}
                  onChange={(e) => setIcon(e.target.value)}
                  className="flex h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm"
                >
                  {SUBJECT_ICON_OPTIONS.map((i) => (
                    <option key={i} value={i}>{i}</option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={createMutation.isPending}>Add</Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  )
}
