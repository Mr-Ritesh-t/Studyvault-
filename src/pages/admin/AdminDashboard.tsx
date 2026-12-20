import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock,
  FileText,
  FolderTree,
  MessageSquare,
  Upload,
  Users,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  fetchAdminStats,
  fetchNoteRequests,
  fetchNotes,
  fetchSubjects,
} from '@/services/studyVaultService'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { cn, formatDate, REQUEST_STATUS_META } from '@/utils'

export function AdminDashboard() {
  const { data: stats } = useQuery({ queryKey: ['admin-stats'], queryFn: fetchAdminStats })
  const { data: subjects = [] } = useQuery({ queryKey: ['subjects', 'all'], queryFn: () => fetchSubjects(false) })
  const { data: notes = [] } = useQuery({ queryKey: ['notes', 'all'], queryFn: () => fetchNotes({ onlyPublished: false }) })
  const { data: requests = [] } = useQuery({ queryKey: ['requests', 'all'], queryFn: () => fetchNoteRequests() })

  const chartData = subjects.slice(0, 6).map((s) => ({
    name: s.name.split(' ')[0],
    notes: s.note_count ?? 0,
    chapters: s.chapter_count ?? 0,
  }))

  const statCards = [
    { label: 'Subjects', value: stats?.totalSubjects ?? 0, icon: BookOpen, color: 'bg-green-50 text-[#15803D]' },
    { label: 'Chapters', value: stats?.totalChapters ?? 0, icon: FolderTree, color: 'bg-emerald-50 text-emerald-700' },
    { label: 'Total Notes', value: stats?.totalNotes ?? 0, icon: FileText, color: 'bg-teal-50 text-teal-700' },
    { label: 'Students', value: stats?.totalStudents ?? 0, icon: Users, color: 'bg-sky-50 text-sky-700' },
    { label: 'Pending Requests', value: stats?.pendingRequests ?? 0, icon: Clock, color: 'bg-amber-50 text-amber-700' },
    { label: 'Completed Requests', value: stats?.completedRequests ?? 0, icon: CheckCircle2, color: 'bg-green-50 text-[#16A34A]' },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#171717]">Admin Dashboard</h1>
          <p className="text-sm text-[#737373]">Manage notes, subjects, chapters, and student requests.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild size="sm">
            <Link to="/admin/upload">
              <Upload className="h-4 w-4" /> Upload Note
            </Link>
          </Button>
          <Button asChild size="sm" variant="outline">
            <Link to="/admin/requests">
              <MessageSquare className="h-4 w-4" /> Manage Requests
            </Link>
          </Button>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {statCards.map(({ label, value, icon: Icon, color }) => (
          <Card key={label} className="p-4">
            <div className={`mb-2.5 flex h-9 w-9 items-center justify-center rounded-lg ${color}`}>
              <Icon className="h-4 w-4" />
            </div>
            <p className="text-2xl font-bold text-[#171717]">{value}</p>
            <p className="text-xs font-medium text-[#737373]">{label}</p>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Analytics Chart */}
        <Card className="p-5 lg:col-span-3">
          <h2 className="mb-4 text-base font-semibold text-[#171717]">Content Overview by Subject</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: '#737373', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: '#737373', fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ borderRadius: 10, border: '1px solid #E5E7EB', fontSize: 12 }}
                />
                <Bar dataKey="notes" name="Notes" fill="#15803D" radius={[6, 6, 0, 0]} />
                <Bar dataKey="chapters" name="Chapters" fill="#22C55E" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Quick Actions */}
        <Card className="p-5 lg:col-span-2">
          <h2 className="mb-4 text-base font-semibold text-[#171717]">Quick Actions</h2>
          <div className="space-y-2.5">
            {[
              { label: 'Manage Subjects', to: '/admin/subjects', icon: BookOpen },
              { label: 'Manage Chapters', to: '/admin/chapters', icon: FolderTree },
              { label: 'Upload Note', to: '/admin/upload', icon: Upload },
              { label: 'View Requests', to: '/admin/requests', icon: MessageSquare },
              { label: 'Manage Students', to: '/admin/students', icon: Users },
            ].map(({ label, to, icon: Icon }) => (
              <Link
                key={to}
                to={to}
                className="flex items-center justify-between rounded-lg border border-[#E5E7EB] p-3 text-sm font-medium text-[#171717] transition-colors hover:border-[#15803D]/40 hover:bg-[#F3F7F4]"
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4 text-[#15803D]" />
                  {label}
                </span>
                <ChevronRight className="h-4 w-4 text-[#737373]" />
              </Link>
            ))}
          </div>
        </Card>
      </div>

      {/* Recent Uploads & Recent Requests */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#171717]">Recent Uploads</h2>
            <Link to="/admin/notes" className="text-xs font-medium text-[#15803D] hover:underline">View all</Link>
          </div>
          <div className="space-y-2.5">
            {notes.slice(0, 4).map((note) => (
              <div key={note.id} className="flex items-center justify-between gap-3 rounded-lg bg-[#FAFAFA] p-3 border border-[#E5E7EB]/70">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-[#171717]">{note.title}</p>
                  <p className="truncate text-xs text-[#737373]">{note.subject?.name} • {formatDate(note.created_at)}</p>
                </div>
                <span className={cn('shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold', note.is_published ? 'bg-green-50 text-[#15803D]' : 'bg-gray-100 text-[#737373]')}>
                  {note.is_published ? 'Published' : 'Draft'}
                </span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#171717]">Recent Student Requests</h2>
            <Link to="/admin/requests" className="text-xs font-medium text-[#15803D] hover:underline">View all</Link>
          </div>
          <div className="space-y-2.5">
            {requests.slice(0, 4).map((req) => {
              const meta = REQUEST_STATUS_META[req.status]
              return (
                <div key={req.id} className="flex items-center justify-between gap-3 rounded-lg bg-[#FAFAFA] p-3 border border-[#E5E7EB]/70">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[#171717]">{req.requested_title}</p>
                    <p className="truncate text-xs text-[#737373]">{req.student?.full_name ?? 'Student'} • {req.subject?.name}</p>
                  </div>
                  <span className={cn('shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold', meta.className)}>
                    {meta.label}
                  </span>
                </div>
              )
            })}
          </div>
        </Card>
      </div>
    </div>
  )
}
