import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { BookOpen, ChevronRight, Search } from 'lucide-react'
import { fetchSubjects } from '@/services/studyVaultService'
import { SubjectIcon } from '@/components/shared/SubjectIcon'
import { EmptyState } from '@/components/shared/EmptyState'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'

export function SubjectsPage() {
  const [query, setQuery] = useState('')
  const basePath = useLocation().pathname.startsWith('/admin/view-notes') ? '/admin/view-notes' : '/student'
  const { data: subjects = [], isLoading } = useQuery({
    queryKey: ['subjects', 'published'],
    queryFn: () => fetchSubjects(true),
  })

  const filtered = subjects.filter(
    (s) =>
      s.name.toLowerCase().includes(query.toLowerCase()) ||
      s.description.toLowerCase().includes(query.toLowerCase())
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#171717]">Subjects</h1>
          <p className="text-sm text-[#737373]">Browse all published academic subjects and chapters.</p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#737373]" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-9 bg-white"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => <Skeleton key={i} className="h-28" />)}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No subjects found"
          description="Try a different search term or check back once more subjects are published."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((subject) => (
            <Link key={subject.id} to={`${basePath}/subjects/${subject.id}`}>
              <Card className="h-full p-5 transition-all hover:border-[#2563EB]/40 hover:shadow-card">
                <div className="flex items-start justify-between gap-3">
                  <SubjectIcon name={subject.icon} />
                  <ChevronRight className="h-4 w-4 text-[#737373]" />
                </div>
                <h2 className="mt-4 text-base font-semibold text-[#171717]">{subject.name}</h2>
                <p className="mt-1 line-clamp-2 text-xs text-[#737373]">{subject.description}</p>
                <div className="mt-4 flex items-center gap-3 text-xs font-medium text-[#2563EB]">
                  <span>{subject.chapter_count ?? 0} Chapters</span>
                  <span className="text-[#E5E7EB]">•</span>
                  <span>{subject.note_count ?? 0} Notes</span>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
