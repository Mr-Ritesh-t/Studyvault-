import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { FileUp, Loader2, Upload, X } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '@/contexts/AuthContext'
import { fetchChapters, fetchSubjects, uploadNoteFile } from '@/services/studyVaultService'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { ALLOWED_FILE_TYPES, formatFileSize, MAX_FILE_SIZE_BYTES } from '@/utils'

export function AdminUploadPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const [subjectId, setSubjectId] = useState('')
  const [chapterId, setChapterId] = useState('')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [allowDownload, setAllowDownload] = useState(true)
  const [isPublished, setIsPublished] = useState(true)
  const [file, setFile] = useState<File | null>(null)
  const [progress, setProgress] = useState(0)

  const { data: subjects = [] } = useQuery({ queryKey: ['subjects', 'all'], queryFn: () => fetchSubjects(false) })
  const { data: chapters = [] } = useQuery({
    queryKey: ['chapters', subjectId],
    queryFn: () => fetchChapters(subjectId, false),
    enabled: Boolean(subjectId),
  })

  const handleFileChange = (selected: File | null) => {
    if (!selected) return
    if (!ALLOWED_FILE_TYPES.includes(selected.type)) {
      toast.error('Only PDF, JPG, JPEG, PNG, and WebP files are allowed.')
      return
    }
    if (selected.size > MAX_FILE_SIZE_BYTES) {
      toast.error('File must be smaller than 25 MB.')
      return
    }
    setFile(selected)
    if (!title) {
      setTitle(selected.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' '))
    }
  }

  const uploadMutation = useMutation({
    mutationFn: async () => {
      if (!file) throw new Error('Please choose a file to upload.')
      setProgress(25)
      const timer = setInterval(() => {
        setProgress((p) => (p < 85 ? p + 15 : p))
      }, 150)
      try {
        const res = await uploadNoteFile(
          {
            subject_id: subjectId,
            chapter_id: chapterId,
            title: title.trim(),
            description: description.trim(),
            allow_download: allowDownload,
            is_published: isPublished,
            uploaded_by: user!.id,
          },
          file
        )
        setProgress(100)
        return res
      } finally {
        clearInterval(timer)
      }
    },
    onSuccess: () => {
      toast.success('Note uploaded successfully!')
      queryClient.invalidateQueries({ queryKey: ['notes'] })
      queryClient.invalidateQueries({ queryKey: ['subjects'] })
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] })
      navigate('/admin/notes')
    },
    onError: (e: Error) => {
      setProgress(0)
      toast.error(e.message)
    },
  })

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#171717]">Upload Note</h1>
        <p className="text-sm text-[#737373]">Upload a PDF or image note directly into a subject chapter.</p>
      </div>

      <Card className="p-6">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (!subjectId || !chapterId) return toast.error('Select both a subject and a chapter.')
            if (!title.trim()) return toast.error('Enter a note title.')
            if (!file) return toast.error('Select a PDF or image file.')
            uploadMutation.mutate()
          }}
          className="space-y-4"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="text-xs font-medium text-[#171717]">Subject *</label>
              <select
                value={subjectId}
                onChange={(e) => {
                  setSubjectId(e.target.value)
                  setChapterId('')
                }}
                className="flex h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm"
              >
                <option value="">Select subject</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-[#171717]">Chapter *</label>
              <select
                value={chapterId}
                onChange={(e) => setChapterId(e.target.value)}
                disabled={!subjectId}
                className="flex h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm disabled:opacity-60"
              >
                <option value="">Select chapter</option>
                {chapters.map((c) => (
                  <option key={c.id} value={c.id}>Ch {c.chapter_number}: {c.title}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-[#171717]">Note Title *</label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Process Management — Notes" />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-[#171717]">Description</label>
            <Textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Detailed notes with examples and diagrams..." />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-[#171717]">Select File (PDF / Image) *</label>
            {file ? (
              <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-[#F3F7F4] p-3.5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-[#171717]">{file.name}</p>
                  <p className="text-xs text-[#737373]">{formatFileSize(file.size)}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setFile(null)}
                  className="rounded-md p-1 text-[#737373] hover:bg-white hover:text-[#DC2626]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#E5E7EB] bg-[#FAFAFA] px-4 py-8 text-center transition-colors hover:border-[#15803D]/50 hover:bg-[#F3F7F4]/50">
                <FileUp className="h-8 w-8 text-[#15803D]" />
                <p className="mt-2 text-sm font-medium text-[#171717]">Click to choose a PDF or image</p>
                <p className="mt-1 text-xs text-[#737373]">PDF, JPG, PNG, WebP up to 25 MB</p>
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,.webp"
                  className="hidden"
                  onChange={(e) => handleFileChange(e.target.files?.[0] ?? null)}
                />
              </label>
            )}
          </div>

          <div className="flex flex-wrap gap-6 pt-1">
            <label className="flex items-center gap-2 text-sm text-[#171717]">
              <input
                type="checkbox"
                checked={allowDownload}
                onChange={(e) => setAllowDownload(e.target.checked)}
                className="h-4 w-4 accent-[#15803D]"
              />
              Allow Download
            </label>
            <label className="flex items-center gap-2 text-sm text-[#171717]">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
                className="h-4 w-4 accent-[#15803D]"
              />
              Publish Note Immediately
            </label>
          </div>

          {progress > 0 && (
            <div className="space-y-1">
              <div className="h-2 w-full overflow-hidden rounded-full bg-[#E5E7EB]">
                <div
                  className="h-full bg-[#15803D] transition-all duration-200"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="text-right text-xs text-[#737373]">Uploading {progress}%</p>
            </div>
          )}

          <Button type="submit" size="lg" className="w-full" disabled={uploadMutation.isPending}>
            {uploadMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            Upload Note
          </Button>
        </form>
      </Card>
    </div>
  )
}
