import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { BookOpen, ChevronRight, FileText, FolderTree, Search } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { fetchChapters, fetchNotes, fetchSubjects } from '@/services/studyVaultService'
import { SubjectIcon } from '@/components/shared/SubjectIcon'
import { EmptyState } from '@/components/shared/EmptyState'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { formatFileSize } from '@/utils'

export function SearchPage() {
  const { user } = useAuth()
  const [params, setParams] = useSearchParams()
  const [query, setQuery] = useState(params.get('q') ?? '')

  const { data: subjects = [] } = useQuery({
    queryKey: ['subjects', 'published'],
    queryFn: () => fetchSubjects(true),
  })
  const { data: chapters = [] } = useQuery({
    queryKey: ['chapters', 'all'],
    queryFn: () => fetchChapters(undefined, true),
  })
  const { data: notes = [] } = useQuery({
    queryKey: ['notes', 'published', user?.id],
    queryFn: () => fetchNotes({ onlyPublished: true, userId: user?.id }),
    enabled: Boolean(user?.id),
  })

  const q = query.trim().toLowerCase()
  const matchedSubjects = q ? subjects.filter((s) => s.name.toLowerCase().includes(q) || s.description.toLowerCase().includes(q)) : subjects
  const matchedChapters = q ? chapters.filter((c) => c.title.toLowerCase().includes(q) || c.description.toLowerCase().includes(q)) : []
  const matchedNotes = q ? notes.filter((n) => n.title.toLowerCase().includes(q) || n.description.toLowerCase().includes(q)) : notes

  const hasResults = matchedSubjects.length > 0 || matchedChapters.length > 0 || matchedNotes.length > 0

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#171717]">Global Search</h1>
        <p className="text-sm text-[#737373]">Find subjects, chapters, and study notes instantly.</p>
      </div>

      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[#737373]" />
        <Input
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setParams(e.target.value ? { q: e.target.value } : {})
          }}
          placeholder="Search Operating Systems, Process Management, Normalization..."
          className="h-11 pl-10 bg-white"
        />
      </div>

      {!hasResults ? (
        <EmptyState
          icon={Search}
          title="No matching results"
          description="Try searching with a different keyword, or submit a note request if the material is missing."
        />
      ) : (
        <div className="space-y-6">
          {matchedNotes.length > 0 && (
            <section>
              <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-[#171717]">
                <FileText className="h-4 w-4 text-[#2563EB]" /> Notes ({matchedNotes.length})
              </h2>
              <div className="space-y-2.5">
                {matchedNotes.map((n) => (
                  <Link key={n.id} to={`/student/notes/${n.id}`}>
                    <Card className="flex items-center gap-3.5 p-3.5 hover:border-[#2563EB]/40">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-50 text-[#DC2626]">
                        <FileText className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-[#171717]">{n.title}</p>
                        <p className="truncate text-xs text-[#737373]">
                          {n.subject?.name} • {n.chapter?.title} • {formatFileSize(n.file_size)}
                        </p>
                      </div>
                      <ChevronRight className="h-4 w-4 text-[#737373]" />
                    </Card>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {matchedChapters.length > 0 && (
            <section>
              <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-[#171717]">
                <FolderTree className="h-4 w-4 text-[#2563EB]" /> Chapters ({matchedChapters.length})
              </h2>
              <div className="space-y-2.5">
                {matchedChapters.map((c) => (
                  <Link key={c.id} to={`/student/chapters/${c.id}`}>
                    <Card className="flex items-center gap-3.5 p-3.5 hover:border-[#2563EB]/40">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#EFF6FF] text-xs font-bold text-[#2563EB]">
                        {String(c.chapter_number).padStart(2, '0')}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-[#171717]">{c.title}</p>
                        <p className="truncate text-xs text-[#737373]">{c.subject?.name}</p>
                      </div>
                      <ChevronRight className="h-4 w-4 text-[#737373]" />
                    </Card>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {matchedSubjects.length > 0 && (
            <section>
              <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-[#171717]">
                <BookOpen className="h-4 w-4 text-[#2563EB]" /> Subjects ({matchedSubjects.length})
              </h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {matchedSubjects.map((s) => (
                  <Link key={s.id} to={`/student/subjects/${s.id}`}>
                    <Card className="flex items-center gap-3 p-3.5 hover:border-[#2563EB]/40">
                      <SubjectIcon name={s.icon} size="sm" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-[#171717]">{s.name}</p>
                        <p className="text-xs text-[#737373]">{s.chapter_count ?? 0} Chapters</p>
                      </div>
                      <ChevronRight className="h-4 w-4 text-[#737373]" />
                    </Card>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  )
}
