import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { BookOpen, ChevronRight, FileUp, Plus, Upload, X } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '@/contexts/AuthContext'
import { createChapter, createSubject, fetchSubjects, uploadNoteFile } from '@/services/studyVaultService'
import { SUBJECT_ICON_OPTIONS, SubjectIcon } from '@/components/shared/SubjectIcon'
import { EmptyState } from '@/components/shared/EmptyState'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Skeleton } from '@/components/ui/skeleton'
import { ALLOWED_FILE_TYPES, MAX_FILE_SIZE_BYTES } from '@/utils'

export function AdminAllSubjectsPage() {
  const queryClient = useQueryClient()
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [icon, setIcon] = useState('BookOpen')
  const [chapterOpen, setChapterOpen] = useState(false)
  const [noteOpen, setNoteOpen] = useState(false)
  const [pendingSubjectId, setPendingSubjectId] = useState('')
  const [pendingSubjectName, setPendingSubjectName] = useState('')
  const [chapterTitle, setChapterTitle] = useState('')
  const [chapterDescription, setChapterDescription] = useState('')
  const [chapterNumber, setChapterNumber] = useState('1')
  const [pendingChapterId, setPendingChapterId] = useState('')
  const [noteTitle, setNoteTitle] = useState('')
  const [noteDescription, setNoteDescription] = useState('')
  const [noteFile, setNoteFile] = useState<File | null>(null)
  const { user } = useAuth()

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
    onSuccess: (subject) => {
      toast.success('Subject added!')
      setPendingSubjectId(subject.id)
      setPendingSubjectName(subject.name)
      setName('')
      setDescription('')
      setIcon('BookOpen')
      setChapterNumber('1')
      setOpen(false)
      setChapterOpen(true)
      queryClient.invalidateQueries({ queryKey: ['subjects'] })
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] })
    },
    onError: (e: Error) => toast.error(e.message),
  })

  const chapterMutation = useMutation({
    mutationFn: () => createChapter({
      subject_id: pendingSubjectId,
      title: chapterTitle.trim(),
      description: chapterDescription.trim(),
      chapter_number: Number(chapterNumber) || 1,
      is_published: true,
    }),
    onSuccess: (chapter) => {
      toast.success('Chapter added!')
      setPendingChapterId(chapter.id)
      setNoteTitle('')
      setNoteDescription('')
      setNoteFile(null)
      setChapterTitle('')
      setChapterDescription('')
      setChapterOpen(false)
      setNoteOpen(true)
      queryClient.invalidateQueries({ queryKey: ['chapters'] })
      queryClient.invalidateQueries({ queryKey: ['subjects'] })
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] })
    },
    onError: (e: Error) => toast.error(e.message),
  })

  const noteMutation = useMutation({
    mutationFn: () => {
      if (!noteFile) throw new Error('Select a PDF or image for the note.')
      if (!user) throw new Error('You must be signed in to upload a note.')
      return uploadNoteFile({
        subject_id: pendingSubjectId,
        chapter_id: pendingChapterId,
        title: noteTitle.trim(),
        description: noteDescription.trim(),
        allow_download: true,
        is_published: true,
        uploaded_by: user.id,
      }, noteFile)
    },
    onSuccess: () => {
      toast.success('Note uploaded!')
      setNoteOpen(false)
      setPendingSubjectId('')
      setPendingSubjectName('')
      setPendingChapterId('')
      setNoteTitle('')
      setNoteDescription('')
      setNoteFile(null)
      queryClient.invalidateQueries({ queryKey: ['notes'] })
      queryClient.invalidateQueries({ queryKey: ['chapters'] })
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

      {chapterOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
          <Card className="w-full max-w-md p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-[#2563EB]">{pendingSubjectName}</p>
                <h2 className="text-base font-bold text-[#171717]">Add Chapter</h2>
              </div>
              <button onClick={() => setChapterOpen(false)} className="rounded p-1 text-[#737373] hover:bg-[#EFF6FF]">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (!chapterTitle.trim()) return toast.error('Chapter title is required')
                chapterMutation.mutate()
              }}
              className="space-y-3"
            >
              <div className="space-y-1">
                <label className="text-xs font-medium text-[#171717]">Chapter Number *</label>
                <Input type="number" min="1" value={chapterNumber} onChange={(e) => setChapterNumber(e.target.value)} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-[#171717]">Chapter Title *</label>
                <Input value={chapterTitle} onChange={(e) => setChapterTitle(e.target.value)} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-[#171717]">Description</label>
                <Textarea value={chapterDescription} onChange={(e) => setChapterDescription(e.target.value)} />
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <Button type="button" variant="outline" onClick={() => setChapterOpen(false)}>Not now</Button>
                <Button type="submit" disabled={chapterMutation.isPending}>Add Chapter</Button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {noteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
          <Card className="w-full max-w-md p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-[#2563EB]">{pendingSubjectName}</p>
                <h2 className="text-base font-bold text-[#171717]">Add First Note</h2>
              </div>
              <button onClick={() => setNoteOpen(false)} className="rounded p-1 text-[#737373] hover:bg-[#EFF6FF]">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (!noteTitle.trim()) return toast.error('Note title is required')
                if (!noteFile) return toast.error('Select a PDF or image')
                noteMutation.mutate()
              }}
              className="space-y-3"
            >
              <div className="space-y-1">
                <label className="text-xs font-medium text-[#171717]">Note Title *</label>
                <Input value={noteTitle} onChange={(e) => setNoteTitle(e.target.value)} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-[#171717]">Description</label>
                <Textarea value={noteDescription} onChange={(e) => setNoteDescription(e.target.value)} />
              </div>
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#E5E7EB] bg-[#FAFAFA] px-4 py-6 text-center hover:border-[#2563EB]/50">
                {noteFile ? <Upload className="h-7 w-7 text-[#2563EB]" /> : <FileUp className="h-7 w-7 text-[#2563EB]" />}
                <span className="mt-2 text-sm font-medium text-[#171717]">
                  {noteFile ? noteFile.name : 'Choose PDF or Image'}
                </span>
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,.webp"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0] ?? null
                    if (!file) return
                    if (!ALLOWED_FILE_TYPES.includes(file.type)) {
                      toast.error('Only PDF, JPG, PNG, and WebP files are allowed')
                      setNoteFile(null)
                      return
                    }
                    if (file.size > MAX_FILE_SIZE_BYTES) {
                      toast.error('File must be smaller than 25 MB')
                      setNoteFile(null)
                      return
                    }
                    setNoteFile(file)
                    if (!noteTitle) setNoteTitle(file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' '))
                  }}
                />
              </label>
              <div className="flex justify-end gap-2 pt-1">
                <Button type="button" variant="outline" onClick={() => setNoteOpen(false)}>Finish without a note</Button>
                <Button type="submit" disabled={noteMutation.isPending}>Upload Note</Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  )
}
