import { Link, useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Bookmark, Eye, FileText, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '@/contexts/AuthContext'
import { fetchBookmarkedNotes, toggleBookmark } from '@/services/studyVaultService'
import { EmptyState } from '@/components/shared/EmptyState'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { formatDate, formatFileSize } from '@/utils'

export function BookmarksPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const { data: bookmarks = [], isLoading } = useQuery({
    queryKey: ['bookmarks', user?.id],
    queryFn: () => fetchBookmarkedNotes(user!.id),
    enabled: Boolean(user?.id),
  })

  const removeMutation = useMutation({
    mutationFn: (noteId: string) => toggleBookmark(user!.id, noteId),
    onSuccess: () => {
      toast.success('Removed from bookmarks')
      queryClient.invalidateQueries({ queryKey: ['bookmarks'] })
      queryClient.invalidateQueries({ queryKey: ['notes'] })
    },
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#171717]">My Bookmarks</h1>
        <p className="text-sm text-[#737373]">Quickly return to notes you saved for revision.</p>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-20" />)}
        </div>
      ) : bookmarks.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title="No bookmarks yet"
          description="Save important notes while reading so you can find them quickly before exams."
          actionLabel="Explore Subjects"
          onAction={() => navigate('/student/subjects')}
        />
      ) : (
        <div className="space-y-3">
          {bookmarks.map((note) => (
            <Card key={note.id} className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-50 text-[#DC2626]">
                <FileText className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="truncate text-sm font-semibold text-[#171717]">{note.title}</h3>
                <p className="truncate text-xs text-[#737373]">
                  {note.subject?.name} • {note.chapter?.title}
                </p>
                <p className="mt-1 text-[11px] text-[#737373]">
                  PDF • {formatFileSize(note.file_size)} • {formatDate(note.created_at)}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Button size="icon" variant="outline" onClick={() => removeMutation.mutate(note.id)} title="Remove bookmark">
                  <Trash2 className="h-4 w-4 text-[#DC2626]" />
                </Button>
                <Button size="sm" asChild>
                  <Link to={`/student/notes/${note.id}`}>
                    <Eye className="h-4 w-4" /> Read
                  </Link>
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
