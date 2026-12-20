import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  Bell,
  Bookmark,
  BookOpen,
  Clock,
  HelpCircle,
  Home,
  LogOut,
  Search,
  User,
} from 'lucide-react'
import { Logo } from '@/components/shared/Logo'
import { DemoBanner } from '@/components/shared/DemoBanner'
import { AnimatedBottomNav } from '@/components/shared/AnimatedBottomNav'
import { MobileSlideMenu } from '@/components/shared/MobileSlideMenu'
import { useAuth } from '@/contexts/AuthContext'
import { cn, getInitials } from '@/utils'
import { useQuery } from '@tanstack/react-query'
import { fetchNotifications } from '@/services/studyVaultService'

const NAV_ITEMS = [
  { label: 'Home', to: '/student/dashboard', icon: Home },
  { label: 'Subjects', to: '/student/subjects', icon: BookOpen },
  { label: 'Search', to: '/student/search', icon: Search },
  { label: 'Bookmarks', to: '/student/bookmarks', icon: Bookmark },
  { label: 'Requests', to: '/student/requests', icon: Clock },
  { label: 'My Doubts', to: '/student/doubts', icon: HelpCircle },
  { label: 'Profile', to: '/student/profile', icon: User },
]

export function StudentLayout() {
  const { user, signOut } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  const { data: notifications = [] } = useQuery({
    queryKey: ['notifications', user?.id],
    queryFn: () => fetchNotifications(user!.id),
    enabled: Boolean(user?.id),
  })
  const unreadCount = notifications.filter((n) => !n.is_read).length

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
          <div className="flex h-16 items-center px-5 border-b border-[#E5E7EB]">
            <Link to="/student/dashboard">
              <Logo size="sm" />
            </Link>
          </div>
          <nav className="flex-1 space-y-1 px-3 py-4">
            {NAV_ITEMS.map(({ label, to, icon: Icon }) => {
              const active = location.pathname === to || location.pathname.startsWith(to + '/')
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
            <Link
              to="/student/notifications"
              className={cn(
                'flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                location.pathname === '/student/notifications'
                  ? 'bg-[#EFF6FF] text-[#2563EB]'
                  : 'text-[#737373] hover:bg-[#EFF6FF]/60 hover:text-[#171717]'
              )}
            >
              <span className="flex items-center gap-3">
                <Bell className="h-4 w-4" />
                Notifications
              </span>
              {unreadCount > 0 && (
                <span className="rounded-full bg-[#2563EB] px-2 py-0.5 text-[11px] font-semibold text-white">
                  {unreadCount}
                </span>
              )}
            </Link>
          </nav>

          <div className="border-t border-[#E5E7EB] p-3">
            <div className="flex items-center gap-2.5 rounded-lg px-2 py-2">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#2563EB] text-xs font-semibold text-white">
                {getInitials(user?.full_name ?? 'ST')}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-[#171717]">{user?.full_name}</p>
                <p className="truncate text-xs text-[#737373]">{user?.email}</p>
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
          {/* Mobile Header */}
          <header
            className="sticky top-0 z-30 flex items-center justify-between border-b border-[#E5E7EB] bg-white px-4 pb-3 lg:hidden"
            style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top))' }}
          >
            <Link to="/student/dashboard">
              <Logo size="sm" />
            </Link>
            <div className="flex items-center gap-2">
              <Link
                to="/student/notifications"
                className="relative rounded-lg p-2 text-[#171717] hover:bg-[#EFF6FF]"
              >
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                  <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#DC2626]" />
                )}
              </Link>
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
                items={[
                  ...NAV_ITEMS,
                  { label: 'Notifications', to: '/student/notifications', icon: Bell },
                ]}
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
        items={NAV_ITEMS.filter((i) => i.label !== 'Search' && i.label !== 'My Doubts').slice(0, 5)}
      />
    </div>
  )
}
