import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { App as CapApp } from '@capacitor/app'
import { Directory, Filesystem } from '@capacitor/filesystem'
import { FileTransfer } from '@capacitor/file-transfer'
import { Share } from '@capacitor/share'
import { Capacitor } from '@capacitor/core'
import {
  ArrowLeft,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  HelpCircle,
  Loader2,
  Maximize2,
  Moon,
  Minimize2,
  RotateCcw,
  Send,
  Share2,
  Sun,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import { Document, pdfjs } from 'react-pdf'
import 'react-pdf/dist/Page/TextLayer.css'
import { toast } from 'sonner'
import { useAuth } from '@/contexts/AuthContext'
import { fetchNoteById, getDownloadSignedUrl, getSignedNoteUrl, toggleBookmark } from '@/services/studyVaultService'
import { createDoubt, createPdfAnnotation, deletePdfAnnotation, fetchPdfAnnotations } from '@/services/doubtService'
import type { AnnotationType } from '@/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Skeleton } from '@/components/ui/skeleton'
import { canDownloadNote, formatDate, formatFileSize, sanitizeFilename } from '@/utils'
import { getReadingProgress, saveReadingProgress } from '@/utils/readingProgress'
import { clampPdfZoom, getPinchZoom } from '@/utils/pdfZoom'
import { normalizePdfRect, type NormalizedPdfRect } from '@/utils/pdfAnnotation'
import { PdfPageView } from '@/components/reader/PdfPageView'
import { getNoteShareUrl } from '@/utils/noteLinks'

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString()

interface PdfDocumentInfo {
  numPages: number
  getPage: (pageNumber: number) => Promise<{
    getViewport: (options: { scale: number }) => { width: number; height: number }
  }>
}

export function NoteViewerPage() {
  const { noteId } = useParams<{ noteId: string }>()
  const location = useLocation()
  const pathname = location.pathname
  const basePath = pathname.startsWith('/admin/view-notes') ? '/admin/view-notes' : pathname.startsWith('/admin') ? '/admin' : '/student'
  const { user, isConfigured } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const queryClient = useQueryClient()
  const [zoom, setZoom] = useState(100)
  const [viewerWidth, setViewerWidth] = useState(0)
  const [numPages, setNumPages] = useState(0)
  const [pdfDocument, setPdfDocument] = useState<PdfDocumentInfo | null>(null)
  const [activePage, setActivePage] = useState(1)
  const [resumePage, setResumePage] = useState(1)
  const [fullscreen, setFullscreen] = useState(false)
  const [nightMode, setNightMode] = useState(false)
  const [isDownloading, setIsDownloading] = useState(false)
  const [showDoubtForm, setShowDoubtForm] = useState(false)
  const [doubtPage, setDoubtPage] = useState(1)
  const [annotationType, setAnnotationType] = useState<AnnotationType>('highlight')
  const [selectedText, setSelectedText] = useState('')
  const [annotationPage, setAnnotationPage] = useState(1)
  const [annotationRect, setAnnotationRect] = useState<NormalizedPdfRect | null>(null)
  const [question, setQuestion] = useState('')
  const [personalNoteDraft, setPersonalNoteDraft] = useState({ key: '', value: '' })
  const [personalNoteDirtyKey, setPersonalNoteDirtyKey] = useState('')
  const [personalNoteSaveStatus, setPersonalNoteSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')
  const viewerRef = useRef<HTMLDivElement>(null)
  const pinchRef = useRef<{ distance: number; zoom: number } | null>(null)
  const zoomRef = useRef(zoom)
  const activePageRef = useRef(1)
  const progressErrorShownRef = useRef(false)
  const [scrollRoot, setScrollRoot] = useState<HTMLDivElement | null>(null)
  const selectedAnnotationId = searchParams.get('annotation')
  const personalNoteKey = user?.id && noteId
    ? `studyvault_imp_${encodeURIComponent(user.id)}_${encodeURIComponent(noteId)}`
    : ''
  const personalImp = personalNoteDraft.key === personalNoteKey ? personalNoteDraft.value : ''
  zoomRef.current = zoom

  const { data: note, isLoading } = useQuery({
    queryKey: ['note', noteId, user?.id],
    queryFn: () => fetchNoteById(noteId!, user?.id),
    enabled: Boolean(noteId && user?.id),
  })

  const { data: signedUrl, isLoading: signedUrlLoading, error: signedUrlError } = useQuery({
    queryKey: ['note-signed-url', note?.file_path, user?.id],
    queryFn: () => getSignedNoteUrl(note!.file_path),
    enabled: Boolean(note?.file_path && isConfigured),
  })

  const {
    data: annotations = [],
    isError: annotationsError,
  } = useQuery({
    queryKey: ['pdf-annotations', note?.id, user?.id],
    queryFn: () => fetchPdfAnnotations(note!.id),
    enabled: Boolean(note?.id && isConfigured),
  })

  useEffect(() => {
    setZoom(100)
    setNumPages(0)
    setPdfDocument(null)
    setActivePage(1)
    activePageRef.current = 1
  }, [noteId])

  useEffect(() => {
    const viewer = viewerRef.current
    if (!viewer) return
    setScrollRoot(viewer)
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
    if (!note || !user?.id) return
    const requestedPage = Number(searchParams.get('page'))
    const savedPage = getReadingProgress(user.id).find((item) => item.noteId === note.id)?.pageNumber
    const initialPage = Number.isInteger(requestedPage) && requestedPage > 0
      ? requestedPage
      : savedPage ?? 1
    setResumePage(initialPage)
    setDoubtPage(initialPage)
  }, [location.search, note?.id, user?.id])

  useEffect(() => {
    if (!numPages || !resumePage) return
    const page = Math.min(numPages, Math.max(1, resumePage))
    if (page !== resumePage) setResumePage(page)
    activePageRef.current = page
    setActivePage(page)
    setDoubtPage(page)
    const frame = requestAnimationFrame(() => {
      viewerRef.current?.querySelector<HTMLElement>(`[data-pdf-page="${page}"]`)?.scrollIntoView({
        block: 'start',
        behavior: page > 1 ? 'smooth' : 'auto',
      })
    })
    return () => cancelAnimationFrame(frame)
  }, [numPages, resumePage])

  useEffect(() => {
    if (!note || !user?.id || !numPages) return
    const timer = window.setTimeout(() => {
      try {
        saveReadingProgress(user.id, {
          noteId: note.id,
          title: note.title,
          subjectName: note.subject?.name,
          chapterTitle: note.chapter?.title,
          pageNumber: activePageRef.current,
          updatedAt: new Date().toISOString(),
        })
      } catch (error) {
        if (!progressErrorShownRef.current) {
          toast.error(error instanceof Error ? error.message : 'Could not save reading progress.')
          progressErrorShownRef.current = true
        }
      }
    }, 500)
    return () => window.clearTimeout(timer)
  }, [activePage, note, numPages, user?.id])

  useEffect(() => {
    if (!personalNoteKey) return
    try {
      const value = localStorage.getItem(personalNoteKey) ?? ''
      setPersonalNoteDraft({ key: personalNoteKey, value })
      setPersonalNoteDirtyKey('')
      setPersonalNoteSaveStatus('idle')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not load your private note.')
      setPersonalNoteDraft({ key: personalNoteKey, value: '' })
      setPersonalNoteDirtyKey('')
      setPersonalNoteSaveStatus('error')
    }
  }, [personalNoteKey])

  const savePersonalNote = useCallback((key: string, value: string) => {
    try {
      localStorage.setItem(key, value)
      setPersonalNoteDirtyKey('')
      setPersonalNoteSaveStatus('saved')
    } catch (error) {
      setPersonalNoteSaveStatus('error')
      toast.error(error instanceof Error ? error.message : 'Could not save your private note.')
    }
  }, [])

  useEffect(() => {
    if (
      !personalNoteKey ||
      personalNoteDraft.key !== personalNoteKey ||
      personalNoteDirtyKey !== personalNoteKey
    ) return
    const timer = window.setTimeout(
      () => savePersonalNote(personalNoteKey, personalNoteDraft.value),
      700
    )
    return () => window.clearTimeout(timer)
  }, [personalNoteDirtyKey, personalNoteDraft, personalNoteKey, savePersonalNote])

  useEffect(() => {
    if (!user?.id) return
    try {
      setNightMode(localStorage.getItem(`studyvault_pdf_night_${encodeURIComponent(user.id)}`) === 'true')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not load reader preferences.')
    }
  }, [user?.id])

  const toggleNightMode = () => {
    const next = !nightMode
    setNightMode(next)
    if (!user?.id) return
    try {
      localStorage.setItem(`studyvault_pdf_night_${encodeURIComponent(user.id)}`, String(next))
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not save reader preferences.')
    }
  }

  const isPdf = Boolean(
    note && (note.file_type === 'application/pdf' || note.file_path.toLowerCase().endsWith('.pdf'))
  )

  const goToPage = (page: number) => {
    if (!Number.isInteger(page) || page < 1 || page > numPages) return
    activePageRef.current = page
    setActivePage(page)
    setResumePage(page)
    setDoubtPage(page)
    viewerRef.current?.querySelector<HTMLElement>(`[data-pdf-page="${page}"]`)?.scrollIntoView({
      block: 'start',
      behavior: 'smooth',
    })
  }

  const handlePageScroll = useCallback(() => {
    const viewer = viewerRef.current
    if (!viewer || !numPages) return
    const center = viewer.getBoundingClientRect().top + viewer.clientHeight / 2
    let closestPage = activePageRef.current
    let closestDistance = Number.POSITIVE_INFINITY
    viewer.querySelectorAll<HTMLElement>('[data-pdf-page]').forEach((page) => {
      const bounds = page.getBoundingClientRect()
      const distance = center < bounds.top
        ? bounds.top - center
        : center > bounds.bottom
          ? center - bounds.bottom
          : 0
      if (distance < closestDistance) {
        closestDistance = distance
        closestPage = Number(page.dataset.pdfPage)
      }
    })
    if (closestPage > 0 && closestPage !== activePageRef.current) {
      activePageRef.current = closestPage
      setActivePage(closestPage)
      setDoubtPage(closestPage)
    }
  }, [numPages])

  useEffect(() => {
    const viewer = viewerRef.current
    if (!viewer) return
    let frame = 0
    const onScroll = () => {
      if (frame) return
      frame = requestAnimationFrame(() => {
        frame = 0
        handlePageScroll()
      })
    }
    viewer.addEventListener('scroll', onScroll, { passive: true })
    handlePageScroll()
    return () => {
      viewer.removeEventListener('scroll', onScroll)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [handlePageScroll, note?.id])

  const handlePdfPageError = useCallback((error: Error) => {
    toast.error(`Could not read PDF page: ${error.message}`)
  }, [])

  const handleAnnotationDraw = (page: number, rect: NormalizedPdfRect) => {
    setAnnotationPage(page)
    setDoubtPage(page)
    setActivePage(page)
    activePageRef.current = page
    setAnnotationRect(rect)
  }

  useEffect(() => {
    if (!showDoubtForm) return
    const onSelectionChange = () => {
      const selection = window.getSelection()
      const text = selection?.toString().trim()
      if (!selection || !text || selection.rangeCount === 0) return
      const range = selection.getRangeAt(0)
      const container = range.commonAncestorContainer
      const element = container.nodeType === Node.ELEMENT_NODE
        ? container as Element
        : container.parentElement
      const page = element?.closest<HTMLElement>('[data-pdf-page]')
      if (!page) return
      const bounds = page.getBoundingClientRect()
      const selectedBounds = range.getBoundingClientRect()
      if (!bounds.width || !bounds.height || !selectedBounds.width || !selectedBounds.height) return

      const pageNumber = Number(page.dataset.pdfPage)
      setSelectedText(text)
      setAnnotationType((current) =>
        current === 'rectangle' || current === 'circle' ? 'highlight' : current
      )
      setAnnotationPage(pageNumber)
      setDoubtPage(pageNumber)
      setActivePage(pageNumber)
      activePageRef.current = pageNumber
      setAnnotationRect(normalizePdfRect(
        (selectedBounds.left - bounds.left) / bounds.width,
        (selectedBounds.top - bounds.top) / bounds.height,
        (selectedBounds.right - bounds.left) / bounds.width,
        (selectedBounds.bottom - bounds.top) / bounds.height
      ))
    }
    document.addEventListener('selectionchange', onSelectionChange)
    return () => document.removeEventListener('selectionchange', onSelectionChange)
  }, [showDoubtForm])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && fullscreen) setFullscreen(false)
    }
    document.addEventListener('keydown', onKeyDown)

    let active = true
    let backButtonListener: { remove: () => Promise<void> } | null = null
    if (Capacitor.isNativePlatform()) {
      void CapApp.addListener('backButton', () => {
        if (fullscreen) {
          setFullscreen(false)
          return
        }
        if (note?.chapter_id) navigate(`${basePath}/chapters/${note.chapter_id}`)
      }).then(
        (listener) => {
          if (active) backButtonListener = listener
          else void listener.remove()
        },
        (error: unknown) => toast.error(error instanceof Error ? error.message : 'Could not handle Android back navigation.')
      )
    }
    return () => {
      active = false
      document.removeEventListener('keydown', onKeyDown)
      if (backButtonListener) void backButtonListener.remove()
    }
  }, [basePath, fullscreen, navigate, note?.chapter_id])

  const handleShare = async () => {
    if (!note) return
    const shareUrl = getNoteShareUrl(note.id, activePage, Capacitor.isNativePlatform(), window.location.origin)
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
    } catch (error) {
      if (error instanceof Error && (error.name === 'AbortError' || /cancel/i.test(error.message))) return
      toast.error(error instanceof Error ? error.message : 'Could not share this note.')
    }
  }

  const handleDownload = async () => {
    if (!note) return
    if (!canDownloadNote(note)) {
      toast.error('Downloading is disabled for this note.')
      return
    }
    if (!signedUrl) {
      toast.error(isConfigured ? 'The note file is not available to download.' : 'Demo notes do not include an uploaded file.')
      return
    }

    setIsDownloading(true)
    try {
      const freshUrl = await getDownloadSignedUrl(note.file_path)
      if (!freshUrl) throw new Error('Could not create a fresh download link.')
      const extension = note.file_path.split('.').pop()?.replace(/[^a-zA-Z0-9]/g, '') || 'pdf'
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-')
      const filename = `${sanitizeFilename(note.title) || 'studyvault-note'}_${timestamp}.${extension}`

      if (Capacitor.isNativePlatform()) {
        let permission = await Filesystem.checkPermissions()
        if (permission.publicStorage !== 'granted') permission = await Filesystem.requestPermissions()
        if (permission.publicStorage !== 'granted') {
          throw new Error('Storage permission was not granted, so the file was not saved.')
        }
        await Filesystem.mkdir({ path: 'StudyVault', directory: Directory.Documents, recursive: true })
        const destination = await Filesystem.getUri({
          path: `StudyVault/${filename}`,
          directory: Directory.Documents,
        })
        const result = await FileTransfer.downloadFile({ url: freshUrl, path: destination.uri })
        if (!result.path) throw new Error('The PDF download finished, but its saved file path could not be verified.')
        toast.success('PDF saved in Documents/StudyVault.')
      } else {
        const response = await fetch(freshUrl)
        if (!response.ok) throw new Error(`Download failed (${response.status}).`)
        const objectUrl = URL.createObjectURL(await response.blob())
        const link = document.createElement('a')
        link.href = objectUrl
        link.download = filename
        link.click()
        window.setTimeout(() => URL.revokeObjectURL(objectUrl), 30_000)
        toast.success('PDF download started.')
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not download this note.')
    } finally {
      setIsDownloading(false)
    }
  }

  const bookmarkMutation = useMutation({
    mutationFn: () => toggleBookmark(user!.id, note!.id),
    onSuccess: (added) => {
      toast.success(added ? 'Bookmarked note' : 'Removed bookmark')
      queryClient.invalidateQueries({ queryKey: ['note', noteId] })
      queryClient.invalidateQueries({ queryKey: ['bookmarks'] })
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const doubtMutation = useMutation({
    mutationFn: async () => {
      let annotationId: string | null = null
      const pageNumber = annotationRect ? annotationPage : doubtPage
      if (selectedText.trim() || annotationRect) {
        const ann = await createPdfAnnotation({
          note_id: note!.id,
          user_id: user!.id,
          page_number: pageNumber,
          annotation_type: annotationType,
          selected_text: selectedText.trim() || null,
          rect_x: annotationRect?.rect_x ?? null,
          rect_y: annotationRect?.rect_y ?? null,
          rect_width: annotationRect?.rect_width ?? null,
          rect_height: annotationRect?.rect_height ?? null,
        })
        annotationId = ann.id
      }
      try {
        return await createDoubt({
          note_id: note!.id,
          subject_id: note!.subject_id,
          chapter_id: note!.chapter_id,
          annotation_id: annotationId,
          page_number: pageNumber,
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
      setAnnotationRect(null)
      setQuestion('')
      queryClient.invalidateQueries({ queryKey: ['doubts'] })
      queryClient.invalidateQueries({ queryKey: ['pdf-annotations', note?.id, user?.id] })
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

  const pageWidth = Math.min(Math.max(viewerWidth - 24, 240), 900)
  const drawingType = annotationType === 'rectangle' || annotationType === 'circle' ? annotationType : null
  const pageProgress = numPages ? (activePage / numPages) * 100 : 0

  return (
    <div className={`space-y-4 ${fullscreen ? 'reader-fullscreen fixed inset-0 z-50 overflow-auto bg-white p-4' : ''}`}>
      {/* Toolbar */}
      <div className="rounded-xl border border-[#E5E7EB] bg-white p-3 shadow-soft">
        <div className="flex flex-wrap items-center justify-between gap-3">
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
            disabled={bookmarkMutation.isPending}
            title="Bookmark"
            aria-label={bookmarkMutation.isPending ? 'Saving bookmark' : 'Bookmark note'}
          >
            <Bookmark className={`h-4 w-4 ${note.is_bookmarked ? 'fill-[#2563EB] text-[#2563EB]' : ''}`} />
          </Button>
          {isPdf && (
            <Button size="icon" variant="outline" onClick={toggleNightMode} title={nightMode ? 'Use light reading mode' : 'Use night reading mode'} aria-label={nightMode ? 'Use light reading mode' : 'Use night reading mode'}>
              {nightMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>
          )}
          <Button size="icon" variant="outline" onClick={() => setFullscreen((f) => !f)} title="Fullscreen" aria-label={fullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}>
            {fullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </Button>
          <Button size="icon" variant="outline" onClick={handleShare} title="Share note" aria-label="Share note">
            <Share2 className="h-4 w-4" />
          </Button>
          {user?.role === 'student' && (
            <Button size="sm" variant="outline" onClick={() => setShowDoubtForm((v) => !v)} aria-label="Ask a doubt">
              <HelpCircle className="h-4 w-4 text-[#2563EB]" />
              <span className="hidden sm:inline">Ask a Doubt</span>
            </Button>
          )}
          {note.allow_download && (
            <Button size="sm" onClick={handleDownload} disabled={isDownloading} aria-label={isDownloading ? 'Saving note' : 'Download note'}>
              {isDownloading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
              <span className="hidden sm:inline">{isDownloading ? 'Saving' : 'Download'}</span>
            </Button>
          )}
        </div>

        {isPdf && (
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#E5E7EB] pt-3">
            <div className="flex items-center gap-1" role="group" aria-label="PDF page navigation">
              <Button size="icon" variant="outline" onClick={() => goToPage(activePage - 1)} disabled={activePage <= 1} aria-label="Previous page">
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Input
                type="number"
                min={1}
                max={numPages || undefined}
                value={activePage}
                onChange={(event) => {
                  const page = Number(event.target.value)
                  if (page > 0) goToPage(page)
                }}
                aria-label="Current PDF page"
                className="h-9 w-[4.5rem] bg-white text-center tabular-nums"
              />
              <span className="whitespace-nowrap text-xs text-[#737373]">of {numPages || '—'}</span>
              <Button size="icon" variant="outline" onClick={() => goToPage(activePage + 1)} disabled={!numPages || activePage >= numPages} aria-label="Next page">
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
            <div
              className="h-2 min-w-20 flex-1 overflow-hidden rounded-full bg-[#E5E7EB]"
              role="progressbar"
              aria-label="Reading progress"
              aria-valuemin={1}
              aria-valuemax={numPages || 1}
              aria-valuenow={activePage}
            >
              <div className="h-full rounded-full bg-[#2563EB] transition-[width]" style={{ width: `${pageProgress}%` }} />
            </div>
            <span className="min-w-10 text-right text-xs tabular-nums text-[#737373]">{Math.round(pageProgress)}%</span>
            <div className="flex items-center gap-1" role="group" aria-label="PDF zoom controls">
              <Button size="icon" variant="outline" onClick={() => setZoom((value) => clampPdfZoom(value - 20))} disabled={zoom <= 50} aria-label="Zoom out">
                <ZoomOut className="h-4 w-4" />
              </Button>
              <Button size="sm" variant="outline" onClick={() => setZoom(100)} aria-label="Reset zoom">
                <RotateCcw className="mr-1 h-3.5 w-3.5" />
                {zoom}%
              </Button>
              <Button size="icon" variant="outline" onClick={() => setZoom((value) => clampPdfZoom(value + 20))} disabled={zoom >= 300} aria-label="Zoom in">
                <ZoomIn className="h-4 w-4" />
              </Button>
            </div>
          </div>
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
              if (isPdf && (!numPages || !Number.isInteger(doubtPage) || doubtPage < 1 || doubtPage > numPages)) {
                return toast.error(`Choose a PDF page from 1 to ${numPages || 'the page count'}.`)
              }
              if (drawingType && !annotationRect) {
                return toast.error(`Drag on the PDF to draw a ${drawingType} around the part you mean.`)
              }
              doubtMutation.mutate()
            }}
            className="grid gap-3 sm:grid-cols-2"
          >
            <div className="space-y-1">
              <label className="text-xs font-medium text-[#171717]">{isPdf ? 'PDF Page Number' : 'Page Number'}</label>
              <Input
                type="number"
                min={1}
                max={numPages || undefined}
                value={doubtPage}
                onChange={(e) => {
                  const page = Number(e.target.value)
                  setDoubtPage(page)
                  setAnnotationRect(null)
                  setSelectedText('')
                  if (page > 0) setAnnotationPage(page)
                }}
                className="bg-white"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-[#171717]">Mark Type</label>
              <select
                value={annotationType}
                onChange={(e) => {
                  setAnnotationType(e.target.value as AnnotationType)
                  setAnnotationRect(null)
                }}
                className="flex h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm"
              >
                <option value="highlight">Text Highlight</option>
                <option value="paragraph_mark">Confusing Paragraph</option>
                <option value="rectangle">Rectangle (Diagram / Formula)</option>
                <option value="circle">Circle (Region)</option>
              </select>
            </div>
            {drawingType && (
              <p className="text-xs text-[#075985] sm:col-span-2">
                Drag directly on the PDF page to mark the {drawingType}. Page {annotationPage} is selected.
              </p>
            )}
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
        className={`overflow-auto rounded-xl border border-[#E5E7EB] p-3 sm:p-6 ${fullscreen ? 'min-h-0 bg-slate-950' : 'min-h-[520px] bg-[#EFF6FF]/60'}`}
        style={{ touchAction: 'pan-x pan-y', height: fullscreen ? 'calc(100dvh - 170px)' : '68vh' }}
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
              onLoadSuccess={(pdf) => {
                setPdfDocument(pdf)
                setNumPages(pdf.numPages)
              }}
              onLoadError={(error) => toast.error(`Could not load PDF: ${error.message}`)}
            >
              {pdfDocument && Array.from({ length: numPages }, (_, index) => (
                <PdfPageView
                  key={index + 1}
                  pdf={pdfDocument}
                  pageNumber={index + 1}
                  width={Math.round(pageWidth * (zoom / 100))}
                  scrollRoot={scrollRoot}
                  annotations={annotations}
                  selectedAnnotationId={selectedAnnotationId}
                  drawingType={showDoubtForm ? drawingType : null}
                  nightMode={nightMode}
                  onDraw={handleAnnotationDraw}
                  onError={handlePdfPageError}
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
          <div role="status" className="mx-auto max-w-xl rounded-xl border border-[#E5E7EB] bg-white p-6 text-center">
            <FileText className="mx-auto h-8 w-8 text-[#737373]" />
            <h2 className="mt-3 text-base font-semibold text-[#171717]">No note file is available</h2>
            <p className="mt-1 text-sm text-[#737373]">
              {isConfigured
                ? 'StudyVault could not create a private link for this file. Check your connection and try again.'
                : 'This demo note has no uploaded PDF or document. Connect Supabase Storage and upload a real file to read it here.'}
            </p>
            {isConfigured && (
              <Button
                className="mt-4"
                variant="outline"
                onClick={() => queryClient.invalidateQueries({ queryKey: ['note-signed-url', note.file_path, user?.id] })}
              >
                Try again
              </Button>
            )}
          </div>
        )}
      </div>
      {annotationsError && (
        <p role="alert" className="text-sm text-red-700">PDF marks could not be loaded. Reload the note before submitting a doubt.</p>
      )}

      {/* Personal IMPs & Private Doubt Notes */}
      <div className="rounded-xl border border-[#DBEAFE] bg-white p-4 shadow-soft space-y-2.5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-[#0F172A]">My IMPs &amp; Private Notes</h2>
            <p className="text-xs text-[#737373]">Private to your account. Changes save automatically.</p>
          </div>
          <span aria-live="polite" className="text-xs text-[#737373]">
            {personalNoteSaveStatus === 'saving' ? 'Saving…' : personalNoteSaveStatus === 'saved' ? 'Saved' : personalNoteSaveStatus === 'error' ? 'Not saved' : ''}
          </span>
        </div>
        {personalNoteDraft.key === personalNoteKey ? (
          <Textarea
            value={personalImp}
            onBlur={() => {
              if (personalNoteDirtyKey === personalNoteKey) savePersonalNote(personalNoteKey, personalImp)
            }}
            onChange={(event) => {
              setPersonalNoteDraft({ key: personalNoteKey, value: event.target.value })
              setPersonalNoteDirtyKey(personalNoteKey)
              setPersonalNoteSaveStatus('saving')
            }}
            className="min-h-[90px]"
          />
        ) : (
          <Skeleton className="h-[90px] w-full" />
        )}
      </div>
    </div>
  )
}
