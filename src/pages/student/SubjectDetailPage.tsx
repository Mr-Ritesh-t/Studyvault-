import { useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, ChevronRight, FolderTree, Plus, Trash2, X } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '@/contexts/AuthContext'
import { createChapter, deleteChapter, fetchChapters, fetchSubjects } from '@/services/studyVaultService'
import { SubjectIcon } from '@/components/shared/SubjectIcon'
import { EmptyState } from '@/components/shared/EmptyState'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Skeleton } from '@/components/ui/skeleton'

export function SubjectDetailPage() {
  const { subjectId } = useParams<{ subjectId: string }>()
  const { user } = useAuth()
  const isAdmin = user?.role === 'admin'
  const queryClient = useQueryClient()
  const pathname = useLocation().pathname
  const basePath = pathname.startsWith('/admin/view-notes') ? '/admin/view-notes' : pathname.startsWith('/admin') ? '/admin' : '/student'
  const subjectsPath = basePath === '/admin/view-notes' ? '/admin/view-notes' : basePath === '/admin' ? '/admin/all-subjects' : '/student/subjects'

  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [chapterNumber, setChapterNumber] = useState('1')

  const { data: subjects = [] } = useQuery({
    queryKey: ['subjects', 'published'],
    queryFn: () => fetchSubjects(!isAdmin),
  })
  const subject = subjects.find((s) => s.id === subjectId)

  const { data: chapters = [], isLoading } = useQuery({
    queryKey: ['chapters', subjectId, isAdmin ? 'all' : 'published'],
    queryFn: () => fetchChapters(subjectId, !isAdmin),
    enabled: Boolean(subjectId),
  })

  const createMutation = useMutation({
    mutationFn: () =>
      createChapter({
        subject_id: subjectId!,
        title: title.trim(),
        description: description.trim(),
        chapter_number: Number(chapterNumber) || chapters.length + 1,
        is_published: true,
      }),
    onSuccess: () => {
      toast.success('Chapter added!')
      setTitle('')
      setDescription('')
      setOpen(false)
      queryClient.invalidateQueries({ queryKey: ['chapters'] })
      queryClient.invalidateQueries({ queryKey: ['subjects'] })
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] })
    },
    onError: (e: Error) => toast.error(e.message),
  })

  const deleteMutation = useMutation({
    mutationFn: deleteChapter,
    onSuccess: (result) => {
      if (result.storageWarning) toast.warning(result.storageWarning)
      else toast.success('Chapter deleted')
      queryClient.invalidateQueries({ queryKey: ['chapters'] })
      queryClient.invalidateQueries({ queryKey: ['subjects'] })
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] })
    },
    onError: (e: Error) => toast.error(e.message),
  })

  return (
    <div className="space-y-6">
      <Link
        to={subjectsPath}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#737373] hover:text-[#2563EB]"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Subjects
      </Link>

      {subject && (
        <div className="flex flex-col gap-4 rounded-2xl border border-[#E5E7EB] bg-[#EFF6FF] p-5 sm:flex-row sm:items-center">
          <SubjectIcon name={subject.icon} size="lg" className="bg-white shadow-soft" />
          <div className="flex-1">
            <h1 className="text-xl font-bold text-[#171717] sm:text-2xl">{subject.name}</h1>
            <p className="mt-1 text-sm text-[#737373]">{subject.description}</p>
            <div className="mt-2.5 flex items-center gap-3 text-xs font-semibold text-[#2563EB]">
              <span>{subject.chapter_count ?? chapters.length} Chapters</span>
              <span>•</span>
              <span>{subject.note_count ?? 0} Available Notes</span>
            </div>
          </div>
        </div>
      )}

      <div>
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-[#171717]">Chapters</h2>
          {isAdmin && (
            <Button
              size="sm"
              onClick={() => {
                setChapterNumber(String(chapters.length + 1))
                setOpen(true)
              }}
            >
              <Plus className="h-4 w-4" /> Add Chapter
            </Button>
          )}
        </div>
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => <Skeleton key={i} className="h-20" />)}
          </div>
        ) : chapters.length === 0 ? (
          <EmptyState
            icon={FolderTree}
            title="No chapters available yet"
            description="Chapters for this subject will appear here once published by an administrator."
          />
        ) : (
          <div className="space-y-3">
            {chapters.map((chapter) => (
              <Card key={chapter.id} className="flex items-center gap-3 p-4 transition-all hover:border-[#2563EB]/40 hover:shadow-card">
                <Link to={`${basePath}/chapters/${chapter.id}`} className="flex min-w-0 flex-1 items-center gap-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#EFF6FF] text-sm font-bold text-[#2563EB]">
                    {String(chapter.chapter_number).padStart(2, '0')}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-sm font-semibold text-[#171717]">{chapter.title}</h3>
                    <p className="mt-0.5 truncate text-xs text-[#737373]">{chapter.description}</p>
                  </div>
                  <Badge variant={chapter.note_count ? 'default' : 'outline'}>
                    {chapter.note_count ?? 0} {chapter.note_count === 1 ? 'Note' : 'Notes'}
                  </Badge>
                  <ChevronRight className="h-4 w-4 shrink-0 text-[#737373]" />
                </Link>
                {isAdmin && (
                  <Button
                    size="icon"
                    variant="outline"
                    title="Delete chapter"
                    onClick={() => {
                      if (confirm(`Delete chapter "${chapter.title}" and its notes?`)) {
                        deleteMutation.mutate(chapter.id)
                      }
                    }}
                  >
                    <Trash2 className="h-4 w-4 text-[#DC2626]" />
                  </Button>
                )}
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Add Chapter Popup */}
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
          <Card className="w-full max-w-md p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#171717]">Add Chapter</h2>
              <button onClick={() => setOpen(false)} className="rounded p-1 text-[#737373] hover:bg-[#EFF6FF]">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (!title.trim()) return toast.error('Chapter title is required')
                createMutation.mutate()
              }}
              className="space-y-3"
            >
              <div className="space-y-1">
                <label className="text-xs font-medium text-[#171717]">Chapter Number *</label>
                <Input type="number" min="1" value={chapterNumber} onChange={(e) => setChapterNumber(e.target.value)} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-[#171717]">Chapter Title *</label>
                <Input value={title} onChange={(e) => setTitle(e.target.value)} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-[#171717]">Description</label>
                <Textarea value={description} onChange={(e) => setDescription(e.target.value)} />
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
