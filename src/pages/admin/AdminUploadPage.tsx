import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Camera, FileText, FileUp, Image as ImageIcon, Loader2, Upload, X } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '@/contexts/AuthContext'
import { fetchChapters, fetchSubjects, uploadNoteFile } from '@/services/studyVaultService'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { ALLOWED_FILE_TYPES, cn, formatFileSize, MAX_FILE_SIZE_BYTES } from '@/utils'

type UploadMode = 'file' | 'photos' | 'text'

export function AdminUploadPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const [mode, setMode] = useState<UploadMode>('file')
  const [subjectId, setSubjectId] = useState('')
  const [chapterId, setChapterId] = useState('')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [allowDownload, setAllowDownload] = useState(true)
  const [isPublished, setIsPublished] = useState(true)
  const [files, setFiles] = useState<File[]>([])
  const [textContent, setTextContent] = useState('')
  const [progress, setProgress] = useState(0)

  const { data: subjects = [] } = useQuery({ queryKey: ['subjects', 'all'], queryFn: () => fetchSubjects(false) })
  const { data: chapters = [] } = useQuery({
    queryKey: ['chapters', subjectId],
    queryFn: () => fetchChapters(subjectId, false),
    enabled: Boolean(subjectId),
  })

  const addFiles = (selectedList: FileList | null) => {
    if (!selectedList || selectedList.length === 0) return
    const valid: File[] = []
    for (const f of Array.from(selectedList)) {
      if (!ALLOWED_FILE_TYPES.includes(f.type)) {
        toast.error(`Skipped "${f.name}" — only PDF, JPG, PNG, WebP allowed.`)
        continue
      }
      if (f.size > MAX_FILE_SIZE_BYTES) {
        toast.error(`Skipped "${f.name}" — must be smaller than 25 MB.`)
        continue
      }
      valid.push(f)
    }
    if (valid.length === 0) return
    setFiles((prev) => (mode === 'file' ? [valid[0]] : [...prev, ...valid]))
    if (!title && valid[0]) {
      setTitle(valid[0].name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' '))
    }
  }

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index))
  }

  const uploadMutation = useMutation({
    mutationFn: async () => {
      if (mode === 'text') {
        if (!textContent.trim()) throw new Error('Please write your text note content.')
        const safeName = `${title.trim().replace(/[^a-z0-9]+/gi, '_').toLowerCase() || 'note'}.txt`
        const textFile = new File([textContent.trim()], safeName, { type: 'text/plain' })
        setProgress(50)
        await uploadNoteFile(
          {
            subject_id: subjectId,
            chapter_id: chapterId,
            title: title.trim(),
            description: description.trim() || textContent.trim().slice(0, 180),
            allow_download: allowDownload,
            is_published: isPublished,
            uploaded_by: user!.id,
          },
          textFile
        )
        setProgress(100)
        return { uploaded: 1, total: 1, completedFiles: [] as File[] }
      }

      if (files.length === 0) throw new Error('Please select at least one file or photo.')

      const batchFiles = [...files]
      const completedFiles: File[] = []
      let uploaded = 0
      for (let i = 0; i < batchFiles.length; i++) {
        const currentFile = batchFiles[i]
        const noteTitle =
          batchFiles.length === 1 ? title.trim() : `${title.trim()} (${i + 1}/${batchFiles.length})`
        try {
          await uploadNoteFile(
            {
              subject_id: subjectId,
              chapter_id: chapterId,
              title: noteTitle,
              description: description.trim(),
              allow_download: allowDownload,
              is_published: isPublished,
              uploaded_by: user!.id,
            },
            currentFile
          )
        } catch (error) {
          if (uploaded === 0) throw error
          return {
            uploaded,
            total: batchFiles.length,
            completedFiles,
            failure: error instanceof Error ? error.message : String(error),
          }
        }
        uploaded++
        completedFiles.push(currentFile)
        setProgress(Math.round(((i + 1) / batchFiles.length) * 100))
      }
      return { uploaded, total: batchFiles.length, completedFiles }
    },
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ['notes'] })
      queryClient.invalidateQueries({ queryKey: ['subjects'] })
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] })
      if ('failure' in result) {
        setFiles((current) => current.filter((file) => !result.completedFiles.includes(file)))
        setProgress(0)
        toast.warning(
          `${result.uploaded} of ${result.total} files were uploaded. The rest remain selected. Failure: ${result.failure}`
        )
        return
      }
      toast.success(
        mode === 'text'
          ? 'Text note saved!'
          : result.total > 1
            ? `${result.total} photos uploaded!`
            : 'Note uploaded successfully!'
      )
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
        <p className="text-sm text-[#737373]">Upload PDFs, take multiple camera photos, or write text notes.</p>
      </div>

      {/* Mode Switcher */}
      <div className="grid grid-cols-3 gap-2 rounded-xl border border-[#E5E7EB] bg-white p-1.5">
        {([
          { id: 'file', label: 'PDF / File', icon: FileUp },
          { id: 'photos', label: 'Camera / Photos', icon: Camera },
          { id: 'text', label: 'Text Note', icon: FileText },
        ] as const).map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setMode(id)
              setFiles([])
              setProgress(0)
            }}
            disabled={uploadMutation.isPending}
            className={cn(
              'flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-colors',
              mode === id ? 'bg-[#2563EB] text-white' : 'text-[#737373] hover:bg-[#EFF6FF] hover:text-[#171717]'
            )}
          >
            <Icon className="h-4 w-4" />
            <span className="truncate">{label}</span>
          </button>
        ))}
      </div>

      <Card className="p-6">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (!subjectId || !chapterId) return toast.error('Select both a subject and a chapter.')
            if (!title.trim()) return toast.error('Enter a note title.')
            uploadMutation.mutate()
          }}
          className="space-y-4"
        >
          <fieldset disabled={uploadMutation.isPending} className="min-w-0 space-y-4">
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
            <Input value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-[#171717]">Description</label>
            <Textarea value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>

          {mode === 'file' && (
            <div className="space-y-2">
              <label className="text-xs font-medium text-[#171717]">Select File (PDF / Image) *</label>
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#E5E7EB] bg-[#FAFAFA] px-4 py-8 text-center transition-colors hover:border-[#2563EB]/50 hover:bg-[#EFF6FF]/50">
                <FileUp className="h-8 w-8 text-[#2563EB]" />
                <p className="mt-2 text-sm font-medium text-[#171717]">Choose PDF or Image</p>
                <p className="mt-1 text-xs text-[#737373]">Max 25 MB</p>
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,.webp"
                  className="hidden"
                  onChange={(e) => addFiles(e.target.files)}
                />
              </label>
            </div>
          )}

          {mode === 'photos' && (
            <div className="space-y-2">
              <label className="text-xs font-medium text-[#171717]">Camera or Gallery (Multiple Photos) *</label>
              <div className="grid grid-cols-2 gap-3">
                <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#2563EB]/40 bg-[#EFF6FF]/50 px-4 py-6 text-center hover:bg-[#EFF6FF]">
                  <Camera className="h-7 w-7 text-[#2563EB]" />
                  <span className="mt-1.5 text-xs font-semibold text-[#1D4ED8]">Take Photo</span>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    className="hidden"
                    onChange={(e) => addFiles(e.target.files)}
                  />
                </label>
                <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#E5E7EB] bg-[#FAFAFA] px-4 py-6 text-center hover:border-[#2563EB]/50">
                  <ImageIcon className="h-7 w-7 text-[#2563EB]" />
                  <span className="mt-1.5 text-xs font-semibold text-[#171717]">Pick Multiple</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(e) => addFiles(e.target.files)}
                  />
                </label>
              </div>
            </div>
          )}

          {mode === 'text' && (
            <div className="space-y-1">
              <label className="text-xs font-medium text-[#171717]">Write Note Text *</label>
              <Textarea
                value={textContent}
                onChange={(e) => setTextContent(e.target.value)}
                className="min-h-[180px]"
              />
            </div>
          )}

          {mode !== 'text' && files.length > 0 && (
            <div className="space-y-2">
              {files.map((f, idx) => (
                <div
                  key={`${f.name}-${idx}`}
                  className="flex items-center justify-between rounded-xl border border-blue-200 bg-[#EFF6FF] p-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[#171717]">{f.name}</p>
                    <p className="text-xs text-[#737373]">{formatFileSize(f.size)}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeFile(idx)}
                    className="rounded-md p-1 text-[#737373] hover:bg-white hover:text-[#DC2626]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-wrap gap-6 pt-1">
            <label className="flex items-center gap-2 text-sm text-[#171717]">
              <input
                type="checkbox"
                checked={allowDownload}
                onChange={(e) => setAllowDownload(e.target.checked)}
                className="h-4 w-4 accent-[#2563EB]"
              />
              Allow Download
            </label>
            <label className="flex items-center gap-2 text-sm text-[#171717]">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
                className="h-4 w-4 accent-[#2563EB]"
              />
              Publish Note Immediately
            </label>
          </div>

          {progress > 0 && (
            <div className="space-y-1">
              <div className="h-2 w-full overflow-hidden rounded-full bg-[#E5E7EB]">
                <div
                  className="h-full bg-[#2563EB] transition-all duration-200"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="text-right text-xs text-[#737373]">Uploading {progress}%</p>
            </div>
          )}

          <Button type="submit" size="lg" className="w-full" disabled={uploadMutation.isPending}>
            {uploadMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            {mode === 'text'
              ? 'Save Text Note'
              : files.length > 1
                ? `Upload ${files.length} Photos`
                : 'Upload Note'}
          </Button>
          </fieldset>
        </form>
      </Card>
    </div>
  )
}
