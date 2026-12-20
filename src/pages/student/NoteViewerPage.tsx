import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft,
  Bookmark,
  Download,
  FileText,
  HelpCircle,
  Loader2,
  Maximize2,
  Minimize2,
  Send,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '@/contexts/AuthContext'
import { fetchNoteById, getSignedNoteUrl, toggleBookmark } from '@/services/studyVaultService'
import { createDoubt, createPdfAnnotation } from '@/services/doubtService'
import type { AnnotationType } from '@/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Skeleton } from '@/components/ui/skeleton'
import { formatDate, formatFileSize } from '@/utils'

export function NoteViewerPage() {
  const { noteId } = useParams<{ noteId: string }>()
  const { user, isConfigured } = useAuth()
  const queryClient = useQueryClient()
  const [zoom, setZoom] = useState(100)
  const [fullscreen, setFullscreen] = useState(false)
  const [showDoubtForm, setShowDoubtForm] = useState(false)
  const [doubtPage, setDoubtPage] = useState(1)
  const [annotationType, setAnnotationType] = useState<AnnotationType>('highlight')
  const [selectedText, setSelectedText] = useState('')
  const [question, setQuestion] = useState('')

  const { data: note, isLoading } = useQuery({
    queryKey: ['note', noteId, user?.id],
    queryFn: () => fetchNoteById(noteId!, user?.id),
    enabled: Boolean(noteId && user?.id),
  })

  const { data: signedUrl } = useQuery({
    queryKey: ['note-signed-url', note?.file_path],
    queryFn: () => getSignedNoteUrl(note!.file_path),
    enabled: Boolean(note?.file_path && isConfigured),
  })

  const bookmarkMutation = useMutation({
    mutationFn: () => toggleBookmark(user!.id, note!.id),
    onSuccess: (added) => {
      toast.success(added ? 'Bookmarked note' : 'Removed bookmark')
      queryClient.invalidateQueries({ queryKey: ['note', noteId] })
      queryClient.invalidateQueries({ queryKey: ['bookmarks'] })
    },
  })

  const doubtMutation = useMutation({
    mutationFn: async () => {
      let annotationId: string | null = null
      if (selectedText.trim() || annotationType !== 'highlight') {
        const ann = await createPdfAnnotation({
          note_id: note!.id,
          user_id: user!.id,
          page_number: doubtPage,
          annotation_type: annotationType,
          selected_text: selectedText.trim() || null,
        })
        annotationId = ann.id
      }
      return createDoubt({
        user_id: user!.id,
        note_id: note!.id,
        subject_id: note!.subject_id,
        chapter_id: note!.chapter_id,
        annotation_id: annotationId,
        page_number: doubtPage,
        selected_text: selectedText.trim() || null,
        question: question.trim(),
      })
    },
    onSuccess: () => {
      toast.success('Doubt sent to admin! You’ll be notified when answered.')
      setShowDoubtForm(false)
      setSelectedText('')
      setQuestion('')
      queryClient.invalidateQueries({ queryKey: ['doubts'] })
    },
    onError: (e: Error) => toast.error(e.message),
  })

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-[520px] w-full" />
      </div>
    )
  }

  if (!note) {
    return (
      <div className="rounded-xl border border-[#E5E7EB] bg-white p-10 text-center">
        <FileText className="mx-auto h-10 w-10 text-[#737373]" />
        <h2 className="mt-3 text-lg font-semibold text-[#171717]">Note not found</h2>
        <p className="mt-1 text-sm text-[#737373]">This note may have been removed or unpublished.</p>
        <Button asChild className="mt-4">
          <Link to="/student/subjects">Browse Subjects</Link>
        </Button>
      </div>
    )
  }

  const handleDownload = () => {
    if (!note.allow_download) {
      toast.error('Downloading is disabled for this note.')
      return
    }
    if (signedUrl) {
      window.open(signedUrl, '_blank', 'noopener,noreferrer')
    } else {
      toast.info('Connect Supabase Storage to download live PDF files.')
    }
  }

  return (
    <div className={`space-y-4 ${fullscreen ? 'fixed inset-0 z-50 bg-white p-4 overflow-auto' : ''}`}>
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5E7EB] bg-white p-3 shadow-soft">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            to={`/student/chapters/${note.chapter_id}`}
            className="rounded-lg p-1.5 text-[#737373] hover:bg-[#F3F7F4] hover:text-[#15803D]"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div className="min-w-0">
            <h1 className="truncate text-sm font-semibold text-[#171717] sm:text-base">{note.title}</h1>
            <p className="truncate text-xs text-[#737373]">
              {note.subject?.name} • {formatFileSize(note.file_size)} • {formatDate(note.created_at)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <Button size="icon" variant="outline" onClick={() => setZoom((z) => Math.max(60, z - 15))} title="Zoom out">
            <ZoomOut className="h-4 w-4" />
          </Button>
          <span className="w-12 text-center text-xs font-medium text-[#171717]">{zoom}%</span>
          <Button size="icon" variant="outline" onClick={() => setZoom((z) => Math.min(180, z + 15))} title="Zoom in">
            <ZoomIn className="h-4 w-4" />
          </Button>
          <Button
            size="icon"
            variant={note.is_bookmarked ? 'secondary' : 'outline'}
            onClick={() => bookmarkMutation.mutate()}
            title="Bookmark"
          >
            <Bookmark className={`h-4 w-4 ${note.is_bookmarked ? 'fill-[#15803D] text-[#15803D]' : ''}`} />
          </Button>
          <Button size="icon" variant="outline" onClick={() => setFullscreen((f) => !f)} title="Fullscreen">
            {fullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </Button>
          <Button size="sm" variant="outline" onClick={() => setShowDoubtForm((v) => !v)}>
            <HelpCircle className="h-4 w-4 text-[#15803D]" />
            <span className="hidden sm:inline">Ask a Doubt</span>
          </Button>
          {note.allow_download && (
            <Button size="sm" onClick={handleDownload}>
              <Download className="h-4 w-4" />
              <span className="hidden sm:inline">Download</span>
            </Button>
          )}
        </div>
      </div>

      {/* Ask a Doubt Panel (Manual Admin Answer — No AI) */}
      {showDoubtForm && (
        <div className="rounded-xl border border-emerald-200 bg-[#F3F7F4] p-4 shadow-soft space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-[#171717]">Ask a Doubt (Answered by Admin)</h2>
              <p className="text-xs text-[#737373]">Linked to {note.title} • {note.subject?.name}</p>
            </div>
            <button onClick={() => setShowDoubtForm(false)} className="rounded p-1 text-[#737373] hover:bg-white">
              <X className="h-4 w-4" />
            </button>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (!question.trim()) return toast.error('Please enter your question.')
              doubtMutation.mutate()
            }}
            className="grid gap-3 sm:grid-cols-2"
          >
            <div className="space-y-1">
              <label className="text-xs font-medium text-[#171717]">PDF Page Number</label>
              <Input
                type="number"
                min={1}
                value={doubtPage}
                onChange={(e) => setDoubtPage(Number(e.target.value) || 1)}
                className="bg-white"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-[#171717]">Mark Type</label>
              <select
                value={annotationType}
                onChange={(e) => setAnnotationType(e.target.value as AnnotationType)}
                className="flex h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm"
              >
                <option value="highlight">Text Highlight</option>
                <option value="paragraph_mark">Confusing Paragraph</option>
                <option value="rectangle">Rectangle (Diagram / Formula)</option>
                <option value="circle">Circle (Region)</option>
              </select>
            </div>
            <div className="space-y-1 sm:col-span-2">
              <label className="text-xs font-medium text-[#171717]">Selected Text / Diagram Note (Optional)</label>
              <Input
                value={selectedText}
                onChange={(e) => setSelectedText(e.target.value)}
                placeholder="Paste the confusing line or describe the diagram/formula..."
                className="bg-white"
              />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <label className="text-xs font-medium text-[#171717]">Your Question *</label>
              <Textarea
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Explain what you're stuck on so the admin can give a clear answer..."
                className="bg-white"
              />
            </div>
            <div className="flex justify-end sm:col-span-2">
              <Button type="submit" disabled={doubtMutation.isPending}>
                {doubtMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                Submit Doubt
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* PDF / Document Surface */}
      <div className="overflow-auto rounded-xl border border-[#E5E7EB] bg-[#F3F7F4]/60 p-4 sm:p-8 min-h-[520px] flex justify-center">
        {signedUrl ? (
          <iframe
            src={signedUrl}
            title={note.title}
            className="h-[72vh] w-full rounded-lg border border-[#E5E7EB] bg-white shadow-soft"
            style={{ maxWidth: `${zoom}%` }}
          />
        ) : (
          <div
            className="w-full rounded-xl border border-[#E5E7EB] bg-white p-8 shadow-card transition-all"
            style={{ maxWidth: `${Math.min(780 * (zoom / 100), 1100)}px` }}
          >
            <div className="mb-6 flex items-center justify-between border-b border-[#E5E7EB] pb-4">
              <span className="rounded-full bg-[#F3F7F4] px-3 py-1 text-xs font-semibold text-[#15803D]">
                Page 1 of 12 • Preview
              </span>
              <span className="text-xs text-[#737373]">
                {note.allow_download ? 'Download enabled' : 'View-only (download disabled)'}
              </span>
            </div>
            <h2 className="text-2xl font-bold text-[#171717]">{note.title}</h2>
            <p className="mt-3 text-sm leading-relaxed text-[#737373]">{note.description}</p>
            <div className="mt-6 space-y-4 text-sm leading-relaxed text-[#171717]">
              <h3 className="text-base font-semibold text-[#15803D]">1. Overview</h3>
              <p>
                This is a clean reader preview displayed in Demo Mode. Once you connect your Supabase project
                and upload real PDFs or images into the private <code className="rounded bg-[#F3F7F4] px-1.5 py-0.5 text-xs">study-notes</code> bucket,
                StudyVault renders the authenticated file using a short-lived signed URL (15-minute expiry).
              </p>
              <div className="rounded-xl border border-emerald-200 bg-[#F3F7F4] p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-[#15803D]">Key Concept Summary</p>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-[#171717]">
                  <li>Private Supabase Storage prevents unauthorized public file sharing.</li>
                  <li>Download restrictions are enforced through the note metadata and viewer controls.</li>
                  <li>Bookmarks stay private to each student account via Row Level Security.</li>
                </ul>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
