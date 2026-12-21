import { useEffect, useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import { Page } from 'react-pdf'
import type { PdfAnnotation, AnnotationType } from '@/types'
import { normalizePdfRect, type NormalizedPdfRect } from '@/utils/pdfAnnotation'
import { Skeleton } from '@/components/ui/skeleton'

interface PdfDocument {
  getPage: (pageNumber: number) => Promise<{
    getViewport: (options: { scale: number }) => { width: number; height: number }
  }>
}

interface PdfPageViewProps {
  pdf: PdfDocument
  pageNumber: number
  width: number
  scrollRoot: HTMLDivElement | null
  annotations: PdfAnnotation[]
  selectedAnnotationId: string | null
  drawingType: Extract<AnnotationType, 'rectangle' | 'circle'> | null
  nightMode: boolean
  onDraw: (pageNumber: number, rect: NormalizedPdfRect) => void
  onError: (error: Error) => void
}

interface Point {
  x: number
  y: number
}

function getPoint(event: PointerEvent<HTMLDivElement>): Point {
  const bounds = event.currentTarget.getBoundingClientRect()
  return {
    x: (event.clientX - bounds.left) / bounds.width,
    y: (event.clientY - bounds.top) / bounds.height,
  }
}

export function PdfPageView({
  pdf,
  pageNumber,
  width,
  scrollRoot,
  annotations,
  selectedAnnotationId,
  drawingType,
  nightMode,
  onDraw,
  onError,
}: PdfPageViewProps) {
  const wrapperRef = useRef<HTMLDivElement>(null)
  const startRef = useRef<Point | null>(null)
  const [isNearViewport, setIsNearViewport] = useState(false)
  const [aspectRatio, setAspectRatio] = useState(1.414)
  const [drawing, setDrawing] = useState<NormalizedPdfRect | null>(null)
  const height = width * aspectRatio

  useEffect(() => {
    let active = true
    void pdf.getPage(pageNumber).then(
      (page) => {
        if (!active) return
        const viewport = page.getViewport({ scale: 1 })
        if (viewport.width > 0) setAspectRatio(viewport.height / viewport.width)
      },
      (error: unknown) => onError(error instanceof Error ? error : new Error(String(error)))
    )
    return () => {
      active = false
    }
  }, [onError, pageNumber, pdf])

  useEffect(() => {
    const node = wrapperRef.current
    if (!node) return
    if (!('IntersectionObserver' in window)) {
      setIsNearViewport(true)
      return
    }
    const observer = new IntersectionObserver(
      ([entry]) => setIsNearViewport(entry.isIntersecting),
      { root: scrollRoot, rootMargin: '900px 0px' }
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [scrollRoot])

  const updateDrawing = (event: PointerEvent<HTMLDivElement>) => {
    const start = startRef.current
    if (!start) return
    const point = getPoint(event)
    const rect = normalizePdfRect(start.x, start.y, point.x, point.y)
    setDrawing(rect)
  }

  const finishDrawing = (event: PointerEvent<HTMLDivElement>) => {
    if (!startRef.current) return
    updateDrawing(event)
    const point = getPoint(event)
    const start = startRef.current
    const rect = normalizePdfRect(start.x, start.y, point.x, point.y)
    if (rect.rect_width >= 0.003 && rect.rect_height >= 0.003) {
      onDraw(pageNumber, rect)
    }
    startRef.current = null
    setDrawing(null)
  }

  return (
    <div
      id={`pdf-page-${pageNumber}`}
      ref={wrapperRef}
      data-pdf-page={pageNumber}
      className="relative mx-auto shrink-0 bg-white shadow-soft"
      style={{ width, height }}
    >
      {isNearViewport ? (
        <Page
          pageNumber={pageNumber}
          width={width}
          renderTextLayer
          renderAnnotationLayer={false}
          className={nightMode ? 'pdf-night-mode' : undefined}
          loading={<Skeleton className="h-full w-full" />}
        />
      ) : (
        <div aria-hidden="true" className="h-full w-full bg-white" />
      )}

      {isNearViewport && annotations.map((annotation) => {
        if (
          annotation.page_number !== pageNumber ||
          annotation.rect_x == null ||
          annotation.rect_y == null ||
          annotation.rect_width == null ||
          annotation.rect_height == null
        ) return null
        const selected = annotation.id === selectedAnnotationId
        const highlight = annotation.annotation_type === 'highlight' || annotation.annotation_type === 'paragraph_mark'
        return (
          <div
            key={annotation.id}
            aria-label={`${annotation.annotation_type} annotation`}
            className="pointer-events-none absolute"
            style={{
              left: `${annotation.rect_x * 100}%`,
              top: `${annotation.rect_y * 100}%`,
              width: `${annotation.rect_width * 100}%`,
              height: `${annotation.rect_height * 100}%`,
              border: `${selected ? 3 : 2}px solid ${annotation.color}`,
              borderRadius: annotation.annotation_type === 'circle' ? '50%' : 2,
              backgroundColor: highlight ? `${annotation.color}35` : 'transparent',
              zIndex: selected ? 3 : 2,
            }}
          />
        )
      })}

      {drawingType && isNearViewport && (
        <div
          aria-label={`Draw ${drawingType} on page ${pageNumber}`}
          className="absolute inset-0 z-10 cursor-crosshair"
          style={{ touchAction: 'none' }}
          onPointerDown={(event) => {
            event.preventDefault()
            const point = getPoint(event)
            startRef.current = point
            const initial = normalizePdfRect(point.x, point.y, point.x, point.y)
            setDrawing(initial)
            event.currentTarget.setPointerCapture(event.pointerId)
          }}
          onPointerMove={updateDrawing}
          onPointerUp={finishDrawing}
          onPointerCancel={finishDrawing}
        >
          {drawing && (
            <div
              className="pointer-events-none absolute border-2 border-sky-500 bg-sky-400/20"
              style={{
                left: `${drawing.rect_x * 100}%`,
                top: `${drawing.rect_y * 100}%`,
                width: `${drawing.rect_width * 100}%`,
                height: `${drawing.rect_height * 100}%`,
                borderRadius: drawingType === 'circle' ? '50%' : 2,
              }}
            />
          )}
        </div>
      )}
    </div>
  )
}
