import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Share } from '@capacitor/share'
import { Capacitor } from '@capacitor/core'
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
  Share2,
  X,
} from 'lucide-react'
import { Document, Page, pdfjs } from 'react-pdf'
import 'react-pdf/dist/Page/TextLayer.css'
import { toast } from 'sonner'
import { useAuth } from '@/contexts/AuthContext'
import { fetchNoteById, getSignedNoteUrl, toggleBookmark } from '@/services/studyVaultService'
import { createDoubt, createPdfAnnotation, deletePdfAnnotation } from '@/services/doubtService'
import type { AnnotationType } from '@/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Skeleton } from '@/components/ui/skeleton'
import { formatDate, formatFileSize } from '@/utils'
import { saveReadingProgress } from '@/utils/readingProgress'
import { getPinchZoom } from '@/utils/pdfZoom'

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString()

export function NoteViewerPage() {
  const { noteId } = useParams<{ noteId: string }>()
  const pathname = useLocation().pathname
  const basePath = pathname.startsWith('/admin/view-notes') ? '/admin/view-notes' : pathname.startsWith('/admin') ? '/admin' : '/student'
  const { user, isConfigured } = useAuth()
  const queryClient = useQueryClient()
  const [zoom, setZoom] = useState(100)
  const [viewerWidth, setViewerWidth] = useState(0)
  const [numPages, setNumPages] = useState(0)
  const [fullscreen, setFullscreen] = useState(false)
  const [showDoubtForm, setShowDoubtForm] = useState(false)
  const [doubtPage, setDoubtPage] = useState(1)
  const [annotationType, setAnnotationType] = useState<AnnotationType>('highlight')
  const [selectedText, setSelectedText] = useState('')
  const [question, setQuestion] = useState('')
  const [personalImp, setPersonalImp] = useState('')
  const viewerRef = useRef<HTMLDivElement>(null)
  const pinchRef = useRef<{ distance: number; zoom: number } | null>(null)
  const zoomRef = useRef(zoom)
  zoomRef.current = zoom

  useEffect(() => {
    if (!noteId) return
    try {
      setPersonalImp(localStorage.getItem(`studyvault_imp_${noteId}`) ?? '')
    } catch {
      // ignore storage errors
    }
  }, [noteId])

  const savePersonalImp = () => {
    if (!noteId) return
    try {
      localStorage.setItem(`studyvault_imp_${noteId}`, personalImp)
      toast.success('Personal IMP / doubt note saved!')
    } catch {
      toast.error('Could not save note.')
    }
  }

  const { data: note, isLoading } = useQuery({
    queryKey: ['note', noteId, user?.id],
    queryFn: () => fetchNoteById(noteId!, user?.id),
    enabled: Boolean(noteId && user?.id),
  })

  const { data: signedUrl, isLoading: signedUrlLoading, error: signedUrlError } = useQuery({
    queryKey: ['note-signed-url', note?.file_path],
    queryFn: () => getSignedNoteUrl(note!.file_path),
    enabled: Boolean(note?.file_path && isConfigured),
  })

  useEffect(() => {
    setZoom(100)
    setNumPages(0)
  }, [noteId])

  useEffect(() => {
    const viewer = viewerRef.current
    if (!viewer) return
    const updateWidth = () => setViewerWidth(viewer.clientWidth)
    const observer = new ResizeObserver(updateWidth)
    observer.observe(viewer)
    updateWidth()
    return () => observer.disconnect()
  }, [note?.id])

  useEffect(() => {
    const viewer = viewerRef.current
    if (!viewer) return
    const distance = (touches: TouchList) =>
      Math.hypot(touches[0].clientX - touches[1].clientX, touches[0].clientY - touches[1].clientY)
    const onTouchStart = (event: TouchEvent) => {
      if (event.touches.length === 2) {
        pinchRef.current = { distance: distance(event.touches), zoom: zoomRef.current }
      }
    }
    const onTouchMove = (event: TouchEvent) => {
      const start = pinchRef.current
      if (event.touches.length !== 2 || !start) return
      if (event.cancelable) event.preventDefault()
      setZoom(getPinchZoom(start.zoom, start.distance, distance(event.touches)))
    }
    const onTouchEnd = (event: TouchEvent) => {
      if (event.touches.length < 2) pinchRef.current = null
    }
    viewer.addEventListener('touchstart', onTouchStart, { passive: true })
    viewer.addEventListener('touchmove', onTouchMove, { passive: false })
    viewer.addEventListener('touchend', onTouchEnd, { passive: true })
    viewer.addEventListener('touchcancel', onTouchEnd, { passive: true })
    return () => {
      viewer.removeEventListener('touchstart', onTouchStart)
      viewer.removeEventListener('touchmove', onTouchMove)
      viewer.removeEventListener('touchend', onTouchEnd)
      viewer.removeEventListener('touchcancel', onTouchEnd)
    }
  }, [note?.id])

  useEffect(() => {
    if (note) {
      saveReadingProgress({
        noteId: note.id,
        title: note.title,
        subjectName: note.subject?.name,
        chapterTitle: note.chapter?.title,
        pageNumber: doubtPage,
        updatedAt: new Date().toISOString(),
      })
    }
  }, [note, doubtPage])

  const handleShare = async () => {
    if (!note) return
    const shareUrl = `${window.location.origin}/student/notes/${note.id}`
    try {
      if (Capacitor.isNativePlatform()) {
        await Share.share({
          title: note.title,
          text: `Check out "${note.title}" on StudyVault`,
          url: shareUrl,
          dialogTitle: 'Share Study Note',
        })
      } else if (navigator.share) {
        await navigator.share({ title: note.title, text: `Check out "${note.title}" on StudyVault`, url: shareUrl })
      } else {
        await navigator.clipboard.writeText(shareUrl)
        toast.success('Note link copied to clipboard!')
      }
    } catch {
      // user cancelled share sheet
    }
  }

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
      try {
        return await createDoubt({
          note_id: note!.id,
          subject_id: note!.subject_id,
          chapter_id: note!.chapter_id,
          annotation_id: annotationId,
          page_number: doubtPage,
          selected_text: selectedText.trim() || null,
          question: question.trim(),
        })
      } catch (error) {
        if (annotationId) {
          try {
            await deletePdfAnnotation(annotationId)
          } catch (cleanupError) {
            throw new Error(
              `${error instanceof Error ? error.message : String(error)}. The temporary PDF annotation could not be removed: ${cleanupError instanceof Error ? cleanupError.message : String(cleanupError)}`
            )
          }
        }
        throw error
      }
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
          <Link to={basePath === '/admin/view-notes' ? '/admin/view-notes' : basePath === '/admin' ? '/admin/notes' : '/student/subjects'}>Browse Subjects</Link>
        </Button>
      </div>
    )
  }

  const isPdf = note.file_type === 'application/pdf' || note.file_path.toLowerCase().endsWith('.pdf')
  const pageWidth = Math.min(Math.max(viewerWidth - 24, 240), 900)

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
            to={`${basePath}/chapters/${note.chapter_id}`}
            className="rounded-lg p-1.5 text-[#737373] hover:bg-[#EFF6FF] hover:text-[#2563EB]"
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
          <Button
            size="icon"
            variant={note.is_bookmarked ? 'secondary' : 'outline'}
            onClick={() => bookmarkMutation.mutate()}
            title="Bookmark"
          >
            <Bookmark className={`h-4 w-4 ${note.is_bookmarked ? 'fill-[#2563EB] text-[#2563EB]' : ''}`} />
          </Button>
          <Button size="icon" variant="outline" onClick={() => setFullscreen((f) => !f)} title="Fullscreen">
            {fullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </Button>
          <Button size="icon" variant="outline" onClick={handleShare} title="Share note">
            <Share2 className="h-4 w-4" />
          </Button>
          <Button size="sm" variant="outline" onClick={() => setShowDoubtForm((v) => !v)}>
            <HelpCircle className="h-4 w-4 text-[#2563EB]" />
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
        <div className="rounded-xl border border-blue-200 bg-[#EFF6FF] p-4 shadow-soft space-y-3">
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
                className="bg-white"
              />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <label className="text-xs font-medium text-[#171717]">Your Question *</label>
              <Textarea
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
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
      <div
        ref={viewerRef}
        className="min-h-[520px] overflow-auto rounded-xl border border-[#E5E7EB] bg-[#EFF6FF]/60 p-3 sm:p-6"
        style={{ touchAction: 'pan-x pan-y' }}
      >
        {signedUrlLoading ? (
          <Skeleton className="h-[68vh] w-full" />
        ) : signedUrlError ? (
          <div role="alert" className="rounded-lg bg-white p-5 text-sm text-red-700">
            Could not open this note: {signedUrlError.message}
          </div>
        ) : signedUrl ? (
          isPdf ? (
            <Document
              file={signedUrl}
              className="mx-auto flex w-fit flex-col items-center gap-3"
              loading={<Skeleton className="h-[68vh] w-[min(100%,720px)]" />}
              error={<p role="alert" className="rounded-lg bg-white p-5 text-sm text-red-700">This PDF could not be rendered. Check your connection and try again.</p>}
              onLoadSuccess={({ numPages: pageCount }) => setNumPages(pageCount)}
              onLoadError={(error) => toast.error(`Could not load PDF: ${error.message}`)}
            >
              {Array.from({ length: numPages }, (_, index) => (
                <Page
                  key={index + 1}
                  pageNumber={index + 1}
                  width={Math.round(pageWidth * (zoom / 100))}
                  renderTextLayer
                  renderAnnotationLayer={false}
                  loading={<Skeleton className="h-[68vh] w-[min(100%,720px)]" />}
                />
              ))}
            </Document>
          ) : note.file_type.startsWith('image/') ? (
            <img
              src={signedUrl}
              alt={note.title}
              className="mx-auto rounded-lg bg-white shadow-soft"
              style={{ width: `${Math.round(pageWidth * (zoom / 100))}px`, maxWidth: 'none' }}
            />
          ) : (
            <iframe
              src={signedUrl}
              title={note.title}
              className="h-[72vh] w-full rounded-lg border border-[#E5E7EB] bg-white shadow-soft"
              style={{ maxWidth: `${zoom}%` }}
            />
          )
        ) : (
          <div
            className="w-full rounded-xl border border-[#E5E7EB] bg-white p-8 shadow-card"
            style={{ maxWidth: `${Math.min(780 * (zoom / 100), 1100)}px` }}
          >
            <div className="mb-6 flex items-center justify-between border-b border-[#E5E7EB] pb-4">
              <span className="rounded-full bg-[#EFF6FF] px-3 py-1 text-xs font-semibold text-[#2563EB]">
                Page 1 of 12 • Preview
              </span>
              <span className="text-xs text-[#737373]">
                {note.allow_download ? 'Download enabled' : 'View-only (download disabled)'}
              </span>
            </div>
            <h2 className="text-2xl font-bold text-[#171717]">{note.title}</h2>
            <p className="mt-3 text-sm leading-relaxed text-[#737373]">{note.description}</p>
            <div className="mt-6 space-y-4 text-sm leading-relaxed text-[#171717]">
              <h3 className="text-base font-semibold text-[#2563EB]">1. Overview</h3>
              <p>
                This is a clean reader preview displayed in Demo Mode. Once you connect your Supabase project
                and upload real PDFs or images into the private <code className="rounded bg-[#EFF6FF] px-1.5 py-0.5 text-xs">study-notes</code> bucket,
                StudyVault renders the authenticated file using a short-lived signed URL (15-minute expiry).
              </p>
              <div className="rounded-xl border border-blue-200 bg-[#EFF6FF] p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-[#2563EB]">Key Concept Summary</p>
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

      {/* Personal IMPs & Private Doubt Notes */}
      <div className="rounded-xl border border-[#DBEAFE] bg-white p-4 shadow-soft space-y-2.5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-[#0F172A]">My IMPs &amp; Private Notes</h2>
            <p className="text-xs text-[#737373]">Jot down important points or personal doubts for this note.</p>
          </div>
          <Button size="sm" onClick={savePersonalImp}>
            Save
          </Button>
        </div>
        <Textarea
          value={personalImp}
          onChange={(e) => setPersonalImp(e.target.value)}
          className="min-h-[90px]"
        />
      </div>
    </div>
  )
}
