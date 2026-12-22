import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import {
  createSubject,
  deleteSubject,
  fetchSubjects,
  updateSubject,
} from '@/services/studyVaultService'
import { SUBJECT_ICON_OPTIONS, SubjectIcon } from '@/components/shared/SubjectIcon'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'

export function AdminSubjectsPage() {
  const queryClient = useQueryClient()
  const [editingId, setEditingId] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [icon, setIcon] = useState('BookOpen')
  const [isPublished, setIsPublished] = useState(true)

  const { data: subjects = [] } = useQuery({
    queryKey: ['subjects', 'all'],
    queryFn: () => fetchSubjects(false),
  })

  const resetForm = () => {
    setEditingId(null)
    setName('')
    setDescription('')
    setIcon('BookOpen')
    setIsPublished(true)
  }

  const saveMutation = useMutation({
    mutationFn: () =>
      editingId
        ? updateSubject(editingId, { name, description, icon, is_published: isPublished })
        : createSubject({ name, description, icon, is_published: isPublished }),
    onSuccess: () => {
      toast.success(editingId ? 'Subject updated' : 'Subject created')
      resetForm()
      queryClient.invalidateQueries({ queryKey: ['subjects'] })
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] })
    },
    onError: (e: Error) => toast.error(e.message),
  })

  const deleteMutation = useMutation({
    mutationFn: deleteSubject,
    onSuccess: (result) => {
      if (result.storageWarning) toast.warning(result.storageWarning)
      else toast.success('Subject deleted')
      queryClient.invalidateQueries({ queryKey: ['subjects'] })
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] })
    },
  })

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <Card className="p-5 h-fit">
        <h1 className="text-lg font-bold text-[#171717]">
          {editingId ? 'Edit Subject' : 'Create Subject'}
        </h1>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (!name.trim()) return toast.error('Subject name is required')
            saveMutation.mutate()
          }}
          className="mt-4 space-y-3.5"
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
          <label className="flex items-center gap-2 text-sm text-[#171717]">
            <input
              type="checkbox"
              checked={isPublished}
              onChange={(e) => setIsPublished(e.target.checked)}
              className="h-4 w-4 accent-[#2563EB]"
            />
            Published (visible to students)
          </label>
          <div className="flex gap-2">
            <Button type="submit" className="flex-1">
              <Plus className="h-4 w-4" /> {editingId ? 'Update' : 'Add Subject'}
            </Button>
            {editingId && (
              <Button type="button" variant="outline" onClick={resetForm}>
                Cancel
              </Button>
            )}
          </div>
        </form>
      </Card>

      <div className="space-y-3 lg:col-span-2">
        <h2 className="text-lg font-bold text-[#171717]">All Subjects ({subjects.length})</h2>
        {subjects.map((sub) => (
          <Card key={sub.id} className="flex items-center gap-3.5 p-4">
            <SubjectIcon name={sub.icon} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <h3 className="truncate text-sm font-semibold text-[#171717]">{sub.name}</h3>
                <Badge variant={sub.is_published ? 'success' : 'outline'}>
                  {sub.is_published ? 'Published' : 'Draft'}
                </Badge>
              </div>
              <p className="mt-0.5 truncate text-xs text-[#737373]">
                {sub.chapter_count ?? 0} Chapters • {sub.note_count ?? 0} Notes
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <Button
                size="icon"
                variant="outline"
                onClick={() => {
                  setEditingId(sub.id)
                  setName(sub.name)
                  setDescription(sub.description)
                  setIcon(sub.icon)
                  setIsPublished(sub.is_published)
                }}
              >
                <Pencil className="h-4 w-4" />
              </Button>
              <Button
                size="icon"
                variant="outline"
                onClick={() => {
                  if (confirm(`Delete "${sub.name}" and its chapters/notes?`)) {
                    deleteMutation.mutate(sub.id)
                  }
                }}
              >
                <Trash2 className="h-4 w-4 text-[#DC2626]" />
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  )
}
