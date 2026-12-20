import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Download, Eye, FileText, Search, Trash2, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { deleteNote, fetchNotes, updateNote } from '@/services/studyVaultService'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { formatDate, formatFileSize } from '@/utils'

export function AdminNotesPage() {
  const queryClient = useQueryClient()
  const [query, setQuery] = useState('')

  const { data: notes = [] } = useQuery({
    queryKey: ['notes', 'all'],
    queryFn: () => fetchNotes({ onlyPublished: false }),
  })

  const toggleMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: { is_published?: boolean; allow_download?: boolean } }) =>
      updateNote(id, payload),
    onSuccess: () => {
      toast.success('Note updated')
      queryClient.invalidateQueries({ queryKey: ['notes'] })
    },
    onError: (e: Error) => toast.error(e.message),
  })

  const delMutation = useMutation({
    mutationFn: ({ id, path }: { id: string; path: string }) => deleteNote(id, path),
    onSuccess: (result) => {
      if (result.storageWarning) toast.warning(result.storageWarning)
      else toast.success('Note deleted')
      queryClient.invalidateQueries({ queryKey: ['notes'] })
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] })
    },
    onError: (e: Error) => toast.error(e.message),
  })

  const filtered = notes.filter(
    (n) =>
      n.title.toLowerCase().includes(query.toLowerCase()) ||
      (n.subject?.name ?? '').toLowerCase().includes(query.toLowerCase())
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#171717]">Manage Notes</h1>
          <p className="text-sm text-[#737373]">Control publishing, downloads, and files across all chapters.</p>
        </div>
        <Button asChild size="sm">
          <Link to="/admin/upload">
            <Upload className="h-4 w-4" /> Upload Note
          </Link>
        </Button>
      </div>

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#737373]" />
        <Input value={query} onChange={(e) => setQuery(e.target.value)} className="pl-9 bg-white" />
      </div>

      <div className="space-y-3">
        {filtered.map((n) => (
          <Card key={n.id} className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-50 text-[#DC2626]">
              <FileText className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="truncate text-sm font-semibold text-[#171717]">{n.title}</h3>
                <Badge variant={n.is_published ? 'success' : 'outline'}>
                  {n.is_published ? 'Published' : 'Draft'}
                </Badge>
              </div>
              <p className="mt-0.5 truncate text-xs text-[#737373]">
                {n.subject?.name} • {n.chapter?.title} • {formatFileSize(n.file_size)} • {formatDate(n.created_at)}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button size="sm" asChild>
                <Link to={`/admin/notes/${n.id}`}>
                  <Eye className="h-3.5 w-3.5" /> View
                </Link>
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => toggleMutation.mutate({ id: n.id, payload: { is_published: !n.is_published } })}
              >
                <Eye className="h-3.5 w-3.5" /> {n.is_published ? 'Unpublish' : 'Publish'}
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => toggleMutation.mutate({ id: n.id, payload: { allow_download: !n.allow_download } })}
              >
                <Download className="h-3.5 w-3.5" /> {n.allow_download ? 'Disable DL' : 'Allow DL'}
              </Button>
              <Button
                size="icon"
                variant="outline"
                onClick={() => {
                  if (confirm(`Delete "${n.title}"?`)) delMutation.mutate({ id: n.id, path: n.file_path })
                }}
              >
                <Trash2 className="h-4 w-4 text-[#DC2626]" />
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  )
}
