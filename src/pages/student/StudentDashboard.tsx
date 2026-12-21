import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  Bookmark,
  BookOpen,
  ChevronRight,
  Clock,
  FileText,
  Search,
  Sparkles,
} from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { fetchAnnouncement, fetchBookmarkedNotes, fetchNoteRequests, fetchNotes, fetchSubjects } from '@/services/studyVaultService'
import { SubjectIcon } from '@/components/shared/SubjectIcon'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { formatDate, formatFileSize } from '@/utils'
import { getReadingProgress } from '@/utils/readingProgress'

export function StudentDashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [searchQuery, setSearchQuery] = useState('')

  const { data: subjects = [], isLoading: loadingSubjects } = useQuery({
    queryKey: ['subjects', 'published'],
    queryFn: () => fetchSubjects(true),
  })

  const { data: notes = [], isLoading: loadingNotes } = useQuery({
    queryKey: ['notes', 'published', user?.id, 4],
    queryFn: () => fetchNotes({ onlyPublished: true, userId: user?.id, limit: 4 }),
    enabled: Boolean(user?.id),
  })

  const { data: announcement = '', isError: announcementError } = useQuery({
    queryKey: ['announcement'],
    queryFn: fetchAnnouncement,
  })

  const { data: bookmarks = [] } = useQuery({
    queryKey: ['bookmarks', user?.id],
    queryFn: () => fetchBookmarkedNotes(user!.id),
    enabled: Boolean(user?.id),
  })

  const { data: requests = [] } = useQuery({
    queryKey: ['requests', user?.id],
    queryFn: () => fetchNoteRequests(user!.id),
    enabled: Boolean(user?.id),
  })

  const firstName = user?.full_name?.split(' ')[0] ?? 'Student'
  const continueItems = user?.id ? getReadingProgress(user.id) : []
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      navigate(`/student/search?q=${encodeURIComponent(searchQuery.trim())}`)
    }
  }

  return (
    <div className="space-y-7">
      {/* Greeting & Search */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#171717]">
            Hi, {firstName} <span className="inline-block">👋</span>
          </h1>
          <p className="mt-1 text-sm text-[#737373]">
            Welcome back! What would you like to study today?
          </p>
        </div>
        <form onSubmit={handleSearch} className="relative w-full md:w-80">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#737373]" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 bg-white"
          />
        </form>
      </div>

      {/* Announcement Banner */}
      {announcement && (
        <div className="rounded-xl border border-blue-200 bg-[#EFF6FF] px-4 py-3 text-sm font-medium text-[#1D4ED8]">
          {announcement}
        </div>
      )}
      {announcementError && (
        <p role="alert" className="text-sm text-red-700">The student announcement could not be loaded.</p>
      )}

      {/* Continue Learning */}
      {continueItems.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-semibold text-[#171717]">Continue Reading</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {continueItems.slice(0, 2).map((item) => (
              <Link key={item.noteId} to={`/student/notes/${item.noteId}?page=${item.pageNumber}`}>
                <Card className="flex items-center gap-3.5 p-4 border-blue-200 bg-[#EFF6FF]/60 transition-all hover:border-[#2563EB]/50 hover:shadow-card">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#0EA5E9] to-[#075985] text-white">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-[#0F172A]">{item.title}</p>
                    <p className="truncate text-xs text-[#075985]">
                      {item.subjectName ?? 'Notes'} • Resume Page {item.pageNumber}
                    </p>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-[#075985]" />
                </Card>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Quick Access Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {[
          { label: 'All Subjects', count: subjects.length, to: '/student/subjects', icon: BookOpen, color: 'text-[#2563EB] bg-blue-50', span: '' },
          { label: 'My Bookmarks', count: bookmarks.length, to: '/student/bookmarks', icon: Bookmark, color: 'text-amber-600 bg-amber-50', span: '' },
          { label: 'My Requests', count: requests.length, to: '/student/requests', icon: Clock, color: 'text-blue-600 bg-blue-50', span: 'col-span-2 sm:col-span-1' },
        ].map(({ label, count, to, icon: Icon, color, span }) => (
          <Link key={label} to={to} className={span}>
            <Card className="p-4 transition-all hover:border-[#2563EB]/30 hover:shadow-card">
              <div className={`mb-2.5 flex h-9 w-9 items-center justify-center rounded-lg ${color}`}>
                <Icon className="h-4 w-4" />
              </div>
              <p className="text-xl font-bold text-[#171717]">{count}</p>
              <p className="text-xs font-medium text-[#737373]">{label}</p>
            </Card>
          </Link>
        ))}
      </div>

      {/* Recently Added Notes */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-[#171717]">Recently Added Notes</h2>
          <Link to="/student/search" className="text-sm font-medium text-[#2563EB] hover:underline">
            Browse All
          </Link>
        </div>
        {loadingNotes ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => <Skeleton key={i} className="h-20" />)}
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {notes.slice(0, 4).map((note) => (
              <Link key={note.id} to={`/student/notes/${note.id}`}>
                <Card className="flex items-start gap-3.5 p-4 transition-all hover:border-[#2563EB]/40 hover:shadow-card">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-red-50 text-[#DC2626]">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-sm font-semibold text-[#171717]">{note.title}</h3>
                    <p className="mt-0.5 truncate text-xs text-[#737373]">
                      {note.subject?.name} • {note.chapter?.title}
                    </p>
                    <p className="mt-1 text-[11px] text-[#737373]">
                      PDF • {formatFileSize(note.file_size)} • {formatDate(note.created_at)}
                    </p>
                  </div>
                  <ChevronRight className="mt-2 h-4 w-4 shrink-0 text-[#737373]" />
                </Card>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
