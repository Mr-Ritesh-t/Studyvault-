import { useState } from 'react'
import { ChevronLeft, ChevronRight, BookOpen, FileText, HelpCircle, Send } from 'lucide-react'
import { cn } from '@/utils'

const PAGES = [
  {
    number: '01',
    title: 'Organize Every Subject',
    subtitle: 'Clean, structured syllabus',
    body: 'Browse published subjects and drill straight into chapter-wise study notes without digging through messy chat groups or folders.',
    icon: BookOpen,
    accent: 'from-[#2563EB] to-[#0EA5E9]',
  },
  {
    number: '02',
    title: 'Read PDFs Anywhere',
    subtitle: 'Built-in viewer & bookmarks',
    body: 'Open notes with zoom controls, fullscreen reading, private bookmarks, and controlled downloads served over short-lived signed URLs.',
    icon: FileText,
    accent: 'from-[#0284C7] to-[#38BDF8]',
  },
  {
    number: '03',
    title: 'Ask Real Doubts',
    subtitle: 'Manual admin answers — no AI',
    body: 'Highlight confusing text or mark a diagram right inside any PDF page. Your question goes directly to the StudyVault admin.',
    icon: HelpCircle,
    accent: 'from-[#1D4ED8] to-[#2563EB]',
  },
  {
    number: '04',
    title: 'Request Missing Notes',
    subtitle: 'Track status to completion',
    body: 'Need notes for an upcoming chapter? Submit a request, track review status, and get notified the moment it is uploaded.',
    icon: Send,
    accent: 'from-[#0EA5E9] to-[#2563EB]',
  },
]

export function PageFlipNotebook() {
  const [page, setPage] = useState(0)
  const [flipping, setFlipping] = useState<'next' | 'prev' | null>(null)

  const goTo = (nextIdx: number, dir: 'next' | 'prev') => {
    if (nextIdx < 0 || nextIdx >= PAGES.length || flipping) return
    setFlipping(dir)
    setTimeout(() => {
      setPage(nextIdx)
      setFlipping(null)
    }, 220)
  }

  const current = PAGES[page]
  const Icon = current.icon

  return (
    <div className="mx-auto w-full max-w-md select-none">
      <div className="relative" style={{ perspective: '1200px' }}>
        {/* Stacked book back-pages */}
        <div className="absolute -bottom-2 left-3 right-3 h-full rounded-2xl border border-[#DBEAFE] bg-[#EFF6FF] -z-10" />
        <div className="absolute -bottom-1 left-1.5 right-1.5 h-full rounded-2xl border border-[#DBEAFE] bg-white -z-10" />

        {/* Active interactive page */}
        <div
          onClick={() => goTo((page + 1) % PAGES.length, 'next')}
          className={cn(
            'cursor-pointer rounded-2xl border border-[#DBEAFE] bg-white p-6 shadow-[0_14px_34px_-12px_rgba(37,99,235,0.22)] transition-all duration-300 ease-out sm:p-8',
            flipping === 'next' && 'opacity-0 [transform:rotateY(-18deg)_scale(0.97)]',
            flipping === 'prev' && 'opacity-0 [transform:rotateY(18deg)_scale(0.97)]',
            !flipping && 'opacity-100 [transform:rotateY(0deg)_scale(1)]'
          )}
        >
          <div className="flex items-center justify-between border-b border-[#EFF6FF] pb-4">
            <span className="text-xs font-bold uppercase tracking-wider text-[#2563EB]">
              StudyVault Guide • {current.number}/{String(PAGES.length).padStart(2, '0')}
            </span>
            <span className="text-[11px] font-medium text-[#737373]">Tap to flip</span>
          </div>

          <div className="mt-6 flex items-center gap-3.5">
            <div className={cn('flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-sm', current.accent)}>
              <Icon className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-[#0F172A]">{current.title}</h3>
              <p className="text-xs font-medium text-[#2563EB]">{current.subtitle}</p>
            </div>
          </div>

          <p className="mt-5 text-sm leading-relaxed text-[#737373] min-h-[72px]">
            {current.body}
          </p>

          <div className="mt-6 flex items-center justify-between pt-3 border-t border-[#EFF6FF]">
            <div className="flex gap-1.5">
              {PAGES.map((p, idx) => (
                <button
                  key={p.number}
                  type="button"
                  aria-label={`Go to page ${idx + 1}`}
                  onClick={(e) => {
                    e.stopPropagation()
                    goTo(idx, idx > page ? 'next' : 'prev')
                  }}
                  className={cn(
                    'h-1.5 rounded-full transition-all duration-300',
                    idx === page ? 'w-6 bg-[#2563EB]' : 'w-1.5 bg-[#DBEAFE] hover:bg-[#38BDF8]'
                  )}
                />
              ))}
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Previous page"
                disabled={page === 0}
                onClick={(e) => {
                  e.stopPropagation()
                  goTo(page - 1, 'prev')
                }}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5E7EB] text-[#171717] transition-colors hover:bg-[#EFF6FF] disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Next page"
                disabled={page === PAGES.length - 1}
                onClick={(e) => {
                  e.stopPropagation()
                  goTo(page + 1, 'next')
                }}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5E7EB] text-[#171717] transition-colors hover:bg-[#EFF6FF] disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
