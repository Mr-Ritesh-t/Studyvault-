import { useLayoutEffect, useState } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  Bell,
  BookOpen,
  FileText,
  FolderTree,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Settings,
  Upload,
  Users,
} from 'lucide-react'
import { toast } from 'sonner'
import { Logo } from '@/components/shared/Logo'
import { DemoBanner } from '@/components/shared/DemoBanner'
import { AnimatedBottomNav } from '@/components/shared/AnimatedBottomNav'
import { MobileSlideMenu } from '@/components/shared/MobileSlideMenu'
import { useAuth } from '@/contexts/AuthContext'
import { cn, getInitials } from '@/utils'

const ADMIN_NAV = [
  { label: 'All Subjects', to: '/admin/all-subjects', icon: BookOpen },
  { label: 'Dashboard', to: '/admin/dashboard', icon: LayoutDashboard },
  { label: 'Manage Subjects', to: '/admin/subjects', icon: BookOpen },
  { label: 'Chapters', to: '/admin/chapters', icon: FolderTree },
  { label: 'Notes', to: '/admin/notes', icon: FileText },
  { label: 'View Notes', to: '/admin/view-notes', icon: BookOpen },
  { label: 'Upload Note', to: '/admin/upload', icon: Upload },
  { label: 'Requests', to: '/admin/requests', icon: MessageSquare },
  { label: 'Doubts', to: '/admin/doubts', icon: HelpCircle },
  { label: 'Students', to: '/admin/students', icon: Users },
  { label: 'Notifications', to: '/admin/notifications', icon: Bell },
  { label: 'Settings', to: '/admin/settings', icon: Settings },
]

const ADMIN_MOBILE_NAV = ADMIN_NAV.filter(
  ({ to }) => !['/admin/view-notes', '/admin/upload', '/admin/requests', '/admin/doubts', '/admin/students'].includes(to)
)

export function AdminLayout() {
  const { user, signOut } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [darkMode, setDarkMode] = useState(() => {
    try {
      return localStorage.getItem('studyvault-admin-theme') === 'dark'
    } catch {
      return false
    }
  })

  useLayoutEffect(() => {
    document.body.classList.toggle('dark', darkMode)
    return () => document.body.classList.remove('dark')
  }, [darkMode])

  const toggleTheme = () => {
    const nextDarkMode = !darkMode
    try {
      localStorage.setItem('studyvault-admin-theme', nextDarkMode ? 'dark' : 'light')
    } catch {
      toast.error('Theme changed, but your preference could not be saved.')
    }
    setDarkMode(nextDarkMode)
  }

  const handleLogout = async () => {
    await signOut()
    navigate('/login')
  }

  return (
    <div className="min-h-[100dvh] bg-[#FAFAFA] flex flex-col">
      <DemoBanner />
      <div className="flex flex-1">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-[#E5E7EB] lg:bg-white lg:sticky lg:top-0 lg:h-screen">
          <div className="flex h-16 items-center justify-between px-5 border-b border-[#E5E7EB]">
            <Link to="/admin/all-subjects">
              <Logo size="sm" />
            </Link>
            <span className="rounded-md bg-[#EFF6FF] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#2563EB]">
              Admin
            </span>
          </div>
          <nav className="flex-1 space-y-1 px-3 py-4 overflow-y-auto">
            {ADMIN_NAV.map(({ label, to, icon: Icon }) => {
              const active = location.pathname === to || (
                to === '/admin/view-notes' && location.pathname.startsWith('/admin/view-notes/')
              )
              return (
                <Link
                  key={to}
                  to={to}
                  className={cn(
                    'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                    active
                      ? 'bg-[#EFF6FF] text-[#2563EB]'
                      : 'text-[#737373] hover:bg-[#EFF6FF]/60 hover:text-[#171717]'
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </Link>
              )
            })}
          </nav>

          <div className="border-t border-[#E5E7EB] p-3">
            <div className="flex items-center gap-2.5 rounded-lg px-2 py-2">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#2563EB] text-xs font-semibold text-white">
                {getInitials(user?.full_name ?? 'AD')}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-[#171717]">{user?.full_name}</p>
                <p className="truncate text-xs text-[#737373]">Administrator</p>
              </div>
              <button
                onClick={handleLogout}
                title="Logout"
                className="rounded-md p-1.5 text-[#737373] hover:bg-red-50 hover:text-[#DC2626] transition-colors"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <div className="flex flex-1 flex-col min-w-0">
          <header
            className="sticky top-0 z-30 flex items-center justify-between border-b border-[#E5E7EB] bg-white px-4 pb-3 lg:hidden"
            style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top))' }}
          >
            <Link to="/admin/all-subjects" className="flex items-center gap-2">
              <Logo size="sm" />
              <span className="rounded bg-[#EFF6FF] px-1.5 py-0.5 text-[10px] font-semibold text-[#2563EB]">ADMIN</span>
            </Link>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleLogout}
                title="Logout"
                aria-label="Logout"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-red-200 bg-red-50 text-[#DC2626] transition-colors hover:bg-red-100 active:scale-95"
              >
                <LogOut className="h-4 w-4" />
              </button>
              <MobileSlideMenu
                items={ADMIN_MOBILE_NAV}
                subtitle="Administrator"
                theme={darkMode ? 'dark' : 'light'}
                onToggleTheme={toggleTheme}
              />
            </div>
          </header>

          <main className="flex-1 px-4 py-6 pb-24 lg:px-8 lg:pb-8 max-w-6xl w-full mx-auto">
            <Outlet />
          </main>
        </div>
      </div>

      {/* Animated Floating Pill Bottom Nav */}
      <AnimatedBottomNav
        items={[
          { label: 'All Subjects', to: '/admin/all-subjects', icon: BookOpen },
          { label: 'Dashboard', to: '/admin/dashboard', icon: LayoutDashboard },
          { label: 'Doubts', to: '/admin/doubts', icon: HelpCircle },
          { label: 'Requests', to: '/admin/requests', icon: MessageSquare },
          { label: 'Students', to: '/admin/students', icon: Users },
        ]}
      />
    </div>
  )
}
