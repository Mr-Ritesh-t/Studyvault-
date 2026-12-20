import { Link, useLocation, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Bookmark, Download, FileText, Eye, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '@/contexts/AuthContext'
import { deleteNote, fetchChapters, fetchNotes, toggleBookmark } from '@/services/studyVaultService'
import { EmptyState } from '@/components/shared/EmptyState'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { formatDate, formatFileSize } from '@/utils'

export function ChapterNotesPage() {
  const { chapterId } = useParams<{ chapterId: string }>()
  const pathname = useLocation().pathname
  const basePath = pathname.startsWith('/admin/view-notes') ? '/admin/view-notes' : pathname.startsWith('/admin') ? '/admin' : '/student'
  const subjectsPath = basePath === '/admin/view-notes' ? '/admin/view-notes' : basePath === '/admin' ? '/admin/chapters' : '/student/subjects'
  const { user } = useAuth()
  const isAdmin = user?.role === 'admin'
  const queryClient = useQueryClient()

  const { data: allChapters = [] } = useQuery({
    queryKey: ['chapters', 'all'],
    queryFn: () => fetchChapters(undefined, !isAdmin),
  })
  const chapter = allChapters.find((c) => c.id === chapterId)

  const { data: notes = [], isLoading } = useQuery({
    queryKey: ['notes', 'chapter', chapterId, user?.id],
    queryFn: () => fetchNotes({ chapterId, onlyPublished: !isAdmin, userId: user?.id }),
    enabled: Boolean(chapterId && user?.id),
  })

  const deleteMutation = useMutation({
    mutationFn: ({ id, path }: { id: string; path: string }) => deleteNote(id, path),
    onSuccess: (result) => {
      if (result.storageWarning) toast.warning(result.storageWarning)
      else toast.success('Note removed')
      queryClient.invalidateQueries({ queryKey: ['notes'] })
      queryClient.invalidateQueries({ queryKey: ['chapters'] })
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] })
    },
    onError: (e: Error) => toast.error(e.message),
  })

  const bookmarkMutation = useMutation({
    mutationFn: (noteId: string) => toggleBookmark(user!.id, noteId),
    onSuccess: (added) => {
      toast.success(added ? 'Added to bookmarks' : 'Removed from bookmarks')
      queryClient.invalidateQueries({ queryKey: ['notes'] })
      queryClient.invalidateQueries({ queryKey: ['bookmarks'] })
    },
  })

  return (
    <div className="space-y-6">
      <Link
        to={chapter ? `${basePath}/subjects/${chapter.subject_id}` : subjectsPath}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#737373] hover:text-[#2563EB]"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Chapters
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#171717]">
            {chapter ? chapter.title : 'Chapter Notes'}
          </h1>
          {chapter?.description && (
            <p className="mt-1 text-sm text-[#737373]">{chapter.description}</p>
          )}
        </div>
        {isAdmin && (
          <Button size="sm" asChild>
            <Link to="/admin/upload">
              <Plus className="h-4 w-4" /> Add Note
            </Link>
          </Button>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-24" />)}
        </div>
      ) : notes.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No notes uploaded yet"
          description="Request this chapter's notes and we'll notify you once an administrator uploads them."
        />
      ) : (
        <div className="space-y-3">
          {notes.map((note) => (
            <Card key={note.id} className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-red-50 text-[#DC2626]">
                <FileText className="h-6 w-6" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-base font-semibold text-[#171717]">{note.title}</h3>
                <p className="mt-0.5 text-xs text-[#737373] line-clamp-2">{note.description}</p>
                <p className="mt-1.5 text-[11px] font-medium text-[#737373]">
                  PDF • {formatFileSize(note.file_size)} • Uploaded {formatDate(note.created_at)}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Button
                  size="icon"
                  variant={note.is_bookmarked ? 'secondary' : 'outline'}
                  onClick={() => bookmarkMutation.mutate(note.id)}
                  title={note.is_bookmarked ? 'Remove bookmark' : 'Bookmark note'}
                >
                  <Bookmark className={`h-4 w-4 ${note.is_bookmarked ? 'fill-[#2563EB] text-[#2563EB]' : ''}`} />
                </Button>
                {note.allow_download && (
                  <Button
                    size="icon"
                    variant="outline"
                    onClick={() => toast.info('Opening note viewer for secure download.')}
                    asChild
                  >
                    <Link to={`${basePath}/notes/${note.id}`}>
                      <Download className="h-4 w-4" />
                    </Link>
                  </Button>
                )}
                <Button size="sm" asChild>
                  <Link to={`${basePath}/notes/${note.id}`}>
                    <Eye className="h-4 w-4" /> Read
                  </Link>
                </Button>
                {isAdmin && (
                  <Button
                    size="icon"
                    variant="outline"
                    title="Delete note"
                    onClick={() => {
                      if (confirm(`Delete "${note.title}"?`)) {
                        deleteMutation.mutate({ id: note.id, path: note.file_path })
                      }
                    }}
                  >
                    <Trash2 className="h-4 w-4 text-[#DC2626]" />
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
