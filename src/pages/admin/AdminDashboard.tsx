import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock,
  FileText,
  FolderTree,
  Megaphone,
  MessageSquare,
  Share2,
  Upload,
  Users,
} from 'lucide-react'
import { Share } from '@capacitor/share'
import { Capacitor } from '@capacitor/core'
import { toast } from 'sonner'
import {
  fetchAdminStats,
  fetchNoteRequests,
  fetchNotes,
  fetchSubjects,
} from '@/services/studyVaultService'
import { ParticleSubjectChart } from '@/components/shared/ParticleSubjectChart'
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
    { label: 'Subjects', value: stats?.totalSubjects ?? 0, icon: BookOpen, color: 'bg-blue-50 text-[#2563EB]' },
    { label: 'Chapters', value: stats?.totalChapters ?? 0, icon: FolderTree, color: 'bg-blue-50 text-blue-700' },
    { label: 'Total Notes', value: stats?.totalNotes ?? 0, icon: FileText, color: 'bg-teal-50 text-teal-700' },
    { label: 'Students', value: stats?.totalStudents ?? 0, icon: Users, color: 'bg-sky-50 text-sky-700' },
    { label: 'Pending Requests', value: stats?.pendingRequests ?? 0, icon: Clock, color: 'bg-amber-50 text-amber-700' },
    { label: 'Completed Requests', value: stats?.completedRequests ?? 0, icon: CheckCircle2, color: 'bg-blue-50 text-[#2563EB]' },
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
        {/* Particle Glass-Tube Subject Chart */}
        <Card className="p-5 lg:col-span-3">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#171717]">Notes per Subject</h2>
            <span className="text-[11px] font-medium text-[#2563EB]">Total files</span>
          </div>
          <ParticleSubjectChart data={chartData} />
        </Card>

        {/* Quick Actions */}
        <Card className="p-5 lg:col-span-2">
          <h2 className="mb-4 text-base font-semibold text-[#171717]">Quick Actions</h2>
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={async () => {
                const url = 'https://studyvault-gray.vercel.app'
                try {
                  if (Capacitor.isNativePlatform()) {
                    await Share.share({ title: 'StudyVault', text: 'Download & use StudyVault for study notes!', url })
                  } else if (navigator.share) {
                    await navigator.share({ title: 'StudyVault', text: 'Download & use StudyVault for study notes!', url })
                  } else {
                    await navigator.clipboard.writeText(url)
                    toast.success('App link copied!')
                  }
                } catch {
                  // cancelled
                }
              }}
              className="flex w-full items-center justify-between rounded-lg border border-[#E5E7EB] p-3 text-sm font-medium text-[#171717] transition-colors hover:border-[#2563EB]/40 hover:bg-[#EFF6FF]"
            >
              <span className="flex items-center gap-3">
                <Share2 className="h-4 w-4 text-[#2563EB]" />
                Share App
              </span>
              <ChevronRight className="h-4 w-4 text-[#737373]" />
            </button>
            {[
              { label: 'Make Announcement', to: '/admin/settings', icon: Megaphone },
              { label: 'View Requests', to: '/admin/requests', icon: MessageSquare },
              { label: 'Manage Students', to: '/admin/students', icon: Users },
            ].map(({ label, to, icon: Icon }) => (
              <Link
                key={to}
                to={to}
                className="flex items-center justify-between rounded-lg border border-[#E5E7EB] p-3 text-sm font-medium text-[#171717] transition-colors hover:border-[#2563EB]/40 hover:bg-[#EFF6FF]"
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4 text-[#2563EB]" />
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
            <Link to="/admin/notes" className="text-xs font-medium text-[#2563EB] hover:underline">View all</Link>
          </div>
          <div className="space-y-2.5">
            {notes.slice(0, 4).map((note) => (
              <div key={note.id} className="flex items-center justify-between gap-3 rounded-lg bg-[#FAFAFA] p-3 border border-[#E5E7EB]/70">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-[#171717]">{note.title}</p>
                  <p className="truncate text-xs text-[#737373]">{note.subject?.name} • {formatDate(note.created_at)}</p>
                </div>
                <span className={cn('shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold', note.is_published ? 'bg-blue-50 text-[#2563EB]' : 'bg-gray-100 text-[#737373]')}>
                  {note.is_published ? 'Published' : 'Draft'}
                </span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#171717]">Recent Student Requests</h2>
            <Link to="/admin/requests" className="text-xs font-medium text-[#2563EB] hover:underline">View all</Link>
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
