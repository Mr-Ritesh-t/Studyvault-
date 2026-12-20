import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Search, ShieldBan, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import { fetchStudents, toggleStudentActive } from '@/services/studyVaultService'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { formatDate, getInitials } from '@/utils'

export function AdminStudentsPage() {
  const queryClient = useQueryClient()
  const [query, setQuery] = useState('')

  const { data: students = [] } = useQuery({
    queryKey: ['students'],
    queryFn: fetchStudents,
  })

  const toggleMutation = useMutation({
    mutationFn: ({ id, is_active }: { id: string; is_active: boolean }) =>
      toggleStudentActive(id, is_active),
    onSuccess: () => {
      toast.success('Student access updated')
      queryClient.invalidateQueries({ queryKey: ['students'] })
    },
  })

  const filtered = students.filter(
    (s) =>
      s.full_name.toLowerCase().includes(query.toLowerCase()) ||
      s.email.toLowerCase().includes(query.toLowerCase())
  )

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#171717]">Registered Students</h1>
        <p className="text-sm text-[#737373]">View student accounts and manage platform access.</p>
      </div>

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#737373]" />
        <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name or email..." className="pl-9 bg-white" />
      </div>

      <div className="space-y-3">
        {filtered.map((s) => (
          <Card key={s.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#2563EB] text-xs font-bold text-white">
              {getInitials(s.full_name)}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <h3 className="truncate text-sm font-semibold text-[#171717]">{s.full_name}</h3>
                <Badge variant={s.is_active ? 'success' : 'destructive'}>
                  {s.is_active ? 'Active' : 'Disabled'}
                </Badge>
              </div>
              <p className="truncate text-xs text-[#737373]">
                {s.email} • Joined {formatDate(s.created_at)}
              </p>
            </div>
            <Button
              size="sm"
              variant={s.is_active ? 'outline' : 'default'}
              onClick={() => toggleMutation.mutate({ id: s.id, is_active: !s.is_active })}
            >
              {s.is_active ? (
                <>
                  <ShieldBan className="h-3.5 w-3.5" /> Disable Access
                </>
              ) : (
                <>
                  <ShieldCheck className="h-3.5 w-3.5" /> Restore Access
                </>
              )}
            </Button>
          </Card>
        ))}
      </div>
    </div>
  )
}
