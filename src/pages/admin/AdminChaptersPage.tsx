import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import {
  createChapter,
  deleteChapter,
  fetchChapters,
  fetchSubjects,
} from '@/services/studyVaultService'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'

export function AdminChaptersPage() {
  const queryClient = useQueryClient()
  const [filterSubjectId, setFilterSubjectId] = useState('')
  const [subjectId, setSubjectId] = useState('')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [chapterNumber, setChapterNumber] = useState('1')

  const { data: subjects = [] } = useQuery({ queryKey: ['subjects', 'all'], queryFn: () => fetchSubjects(false) })
  const { data: chapters = [] } = useQuery({
    queryKey: ['chapters', filterSubjectId || 'all'],
    queryFn: () => fetchChapters(filterSubjectId || undefined, false),
  })

  const createMutation = useMutation({
    mutationFn: () =>
      createChapter({
        subject_id: subjectId,
        title: title.trim(),
        description: description.trim(),
        chapter_number: Number(chapterNumber) || 1,
        is_published: true,
      }),
    onSuccess: () => {
      toast.success('Chapter created')
      setTitle('')
      setDescription('')
      queryClient.invalidateQueries({ queryKey: ['chapters'] })
      queryClient.invalidateQueries({ queryKey: ['subjects'] })
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] })
    },
    onError: (e: Error) => toast.error(e.message),
  })

  const delMutation = useMutation({
    mutationFn: deleteChapter,
    onSuccess: (result) => {
      if (result.storageWarning) toast.warning(result.storageWarning)
      else toast.success('Chapter deleted')
      queryClient.invalidateQueries({ queryKey: ['chapters'] })
      queryClient.invalidateQueries({ queryKey: ['subjects'] })
    },
  })

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <Card className="p-5 h-fit">
        <h1 className="text-lg font-bold text-[#171717]">Add Chapter</h1>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (!subjectId) return toast.error('Select a subject')
            if (!title.trim()) return toast.error('Enter a chapter title')
            createMutation.mutate()
          }}
          className="mt-4 space-y-3.5"
        >
          <div className="space-y-1">
            <label className="text-xs font-medium text-[#171717]">Subject *</label>
            <select
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              className="flex h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm"
            >
              <option value="">Select subject</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>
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
          <Button type="submit" className="w-full">
            <Plus className="h-4 w-4" /> Create Chapter
          </Button>
        </form>
      </Card>

      <div className="space-y-4 lg:col-span-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-[#171717]">Chapters ({chapters.length})</h2>
          <select
            value={filterSubjectId}
            onChange={(e) => setFilterSubjectId(e.target.value)}
            className="h-9 rounded-lg border border-[#E5E7EB] bg-white px-3 text-xs font-medium"
          >
            <option value="">All Subjects</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </div>

        <div className="space-y-2.5">
          {chapters.map((ch) => (
            <Card key={ch.id} className="flex items-center gap-3.5 p-4">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#EFF6FF] text-xs font-bold text-[#2563EB]">
                {String(ch.chapter_number).padStart(2, '0')}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-[#171717]">{ch.title}</p>
                <p className="truncate text-xs text-[#737373]">{ch.subject?.name}</p>
              </div>
              <Badge>{ch.note_count ?? 0} Notes</Badge>
              <Button
                size="icon"
                variant="outline"
                onClick={() => {
                  if (confirm(`Delete chapter "${ch.title}"?`)) delMutation.mutate(ch.id)
                }}
              >
                <Trash2 className="h-4 w-4 text-[#DC2626]" />
              </Button>
            </Card>
          ))}
        </div>
      </div>
    </div>
  )
}
