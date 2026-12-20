import { Link, useLocation, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, ChevronRight, FolderTree } from 'lucide-react'
import { fetchChapters, fetchSubjects } from '@/services/studyVaultService'
import { SubjectIcon } from '@/components/shared/SubjectIcon'
import { EmptyState } from '@/components/shared/EmptyState'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'

export function SubjectDetailPage() {
  const { subjectId } = useParams<{ subjectId: string }>()
  const pathname = useLocation().pathname
  const basePath = pathname.startsWith('/admin/view-notes') ? '/admin/view-notes' : pathname.startsWith('/admin') ? '/admin' : '/student'
  const subjectsPath = basePath === '/admin/view-notes' ? '/admin/view-notes' : basePath === '/admin' ? '/admin/subjects' : '/student/subjects'

  const { data: subjects = [] } = useQuery({
    queryKey: ['subjects', 'published'],
    queryFn: () => fetchSubjects(true),
  })
  const subject = subjects.find((s) => s.id === subjectId)

  const { data: chapters = [], isLoading } = useQuery({
    queryKey: ['chapters', subjectId, 'published'],
    queryFn: () => fetchChapters(subjectId, true),
    enabled: Boolean(subjectId),
  })

  return (
    <div className="space-y-6">
      <Link
        to={subjectsPath}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#737373] hover:text-[#2563EB]"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Subjects
      </Link>

      {subject && (
        <div className="flex flex-col gap-4 rounded-2xl border border-[#E5E7EB] bg-[#EFF6FF] p-5 sm:flex-row sm:items-center">
          <SubjectIcon name={subject.icon} size="lg" className="bg-white shadow-soft" />
          <div className="flex-1">
            <h1 className="text-xl font-bold text-[#171717] sm:text-2xl">{subject.name}</h1>
            <p className="mt-1 text-sm text-[#737373]">{subject.description}</p>
            <div className="mt-2.5 flex items-center gap-3 text-xs font-semibold text-[#2563EB]">
              <span>{subject.chapter_count ?? chapters.length} Chapters</span>
              <span>•</span>
              <span>{subject.note_count ?? 0} Available Notes</span>
            </div>
          </div>
        </div>
      )}

      <div>
        <h2 className="mb-3 text-lg font-semibold text-[#171717]">Chapters</h2>
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => <Skeleton key={i} className="h-20" />)}
          </div>
        ) : chapters.length === 0 ? (
          <EmptyState
            icon={FolderTree}
            title="No chapters available yet"
            description="Chapters for this subject will appear here once published by an administrator."
          />
        ) : (
          <div className="space-y-3">
            {chapters.map((chapter) => (
              <Link key={chapter.id} to={`${basePath}/chapters/${chapter.id}`}>
                <Card className="flex items-center gap-4 p-4 transition-all hover:border-[#2563EB]/40 hover:shadow-card">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#EFF6FF] text-sm font-bold text-[#2563EB]">
                    {String(chapter.chapter_number).padStart(2, '0')}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-sm font-semibold text-[#171717]">{chapter.title}</h3>
                    <p className="mt-0.5 truncate text-xs text-[#737373]">{chapter.description}</p>
                  </div>
                  <Badge variant={chapter.note_count ? 'default' : 'outline'}>
                    {chapter.note_count ?? 0} {chapter.note_count === 1 ? 'Note' : 'Notes'}
                  </Badge>
                  <ChevronRight className="h-4 w-4 shrink-0 text-[#737373]" />
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
