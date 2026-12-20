import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ChevronRight, LogOut, Moon, Sun, type LucideIcon } from 'lucide-react'
import { cn, getInitials } from '@/utils'
import { useAuth } from '@/contexts/AuthContext'

export interface SlideMenuItem {
  label: string
  to: string
  icon: LucideIcon
}

interface MobileSlideMenuProps {
  items: SlideMenuItem[]
  subtitle?: string
  theme?: 'light' | 'dark'
  onToggleTheme?: () => void
}

/**
 * Apple-style frosted-glass mobile slide menu triggered by a minimal animated
 * two-line menu button in the mobile header.
 */
export function MobileSlideMenu({ items, subtitle, theme, onToggleTheme }: MobileSlideMenuProps) {
  const [open, setOpen] = useState(false)
  const { user, signOut } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  const handleLogout = async () => {
    setOpen(false)
    await signOut()
    navigate('/login')
  }

  return (
    <>
      {/* Animated 2-line Apple-style menu toggle */}
      <button
        type="button"
        aria-label={open ? 'Close menu' : 'Open menu'}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="relative z-50 flex h-9 w-9 flex-col items-center justify-center gap-1.5 rounded-xl border border-[#DBEAFE] bg-[#EFF6FF]/70 text-[#0F172A] transition-colors active:scale-95"
      >
        <span
          className={cn(
            'block h-[2px] w-4 rounded-full bg-[#2563EB] transition-transform duration-300 ease-out',
            open && 'translate-y-[4px] rotate-45'
          )}
        />
        <span
          className={cn(
            'block h-[2px] w-4 rounded-full bg-[#2563EB] transition-transform duration-300 ease-out',
            open && '-translate-y-[4px] -rotate-45'
          )}
        />
      </button>

      {/* Backdrop + Frosted Slide Panel */}
      <div
        className={cn(
          'fixed inset-0 z-40 transition-all duration-300 lg:hidden',
          open ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
        )}
      >
        {/* Dimmed blurred backdrop */}
        <div
          onClick={() => setOpen(false)}
          className="absolute inset-0 bg-[#0F172A]/20 backdrop-blur-sm"
        />

        {/* Slide-in frosted sheet */}
        <aside
          className={cn(
            'absolute inset-y-0 right-0 flex w-[82%] max-w-xs flex-col border-l border-[#DBEAFE] bg-white/95 shadow-2xl backdrop-blur-2xl transition-transform duration-300 ease-out',
            open ? 'translate-x-0' : 'translate-x-full'
          )}
          style={{
            paddingTop: 'max(4.5rem, calc(env(safe-area-inset-top) + 3.5rem))',
            paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom))',
          }}
        >
          {/* User summary */}
          <div className="mx-4 mb-4 flex items-center gap-3 rounded-2xl border border-[#DBEAFE] bg-[#EFF6FF]/70 p-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#2563EB] to-[#0EA5E9] text-sm font-bold text-white shadow-sm">
              {getInitials(user?.full_name ?? 'SV')}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-[#0F172A]">{user?.full_name}</p>
              <p className="truncate text-xs text-[#737373]">{subtitle ?? user?.email}</p>
            </div>
          </div>

          {/* Menu Items */}
          <nav className="flex-1 space-y-1 overflow-y-auto px-3">
            {items.map(({ label, to, icon: Icon }) => {
              const active = location.pathname === to || (
                to === '/admin/view-notes' && location.pathname.startsWith('/admin/view-notes/')
              )
              return (
                <Link
                  key={to}
                  to={to}
                  onClick={() => setOpen(false)}
                  className={cn(
                    'flex items-center justify-between rounded-xl px-3.5 py-3 text-sm font-medium transition-all active:scale-[0.98]',
                    active
                      ? 'bg-[#EFF6FF] text-[#2563EB] font-semibold'
                      : 'text-[#171717] hover:bg-[#EFF6FF]/60'
                  )}
                >
                  <span className="flex items-center gap-3">
                    <Icon className={cn('h-4 w-4', active ? 'text-[#2563EB]' : 'text-[#737373]')} />
                    {label}
                  </span>
                  <ChevronRight className="h-4 w-4 text-[#737373]/60" />
                </Link>
              )
            })}
          </nav>

          {onToggleTheme && (
            <div className="px-3 pt-3">
              <button
                type="button"
                aria-label={theme === 'dark' ? 'Switch to day mode' : 'Switch to night mode'}
                aria-pressed={theme === 'dark'}
                onClick={onToggleTheme}
                className="flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium text-[#171717] transition-colors hover:bg-[#EFF6FF]/60"
              >
                {theme === 'dark' ? (
                  <Sun className="h-4 w-4 text-amber-500" />
                ) : (
                  <Moon className="h-4 w-4 text-[#737373]" />
                )}
                {theme === 'dark' ? 'Day mode' : 'Night mode'}
              </button>
            </div>
          )}

          {/* Logout */}
          <div className="border-t border-[#E5E7EB] px-3 pt-3 mt-2">
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-semibold text-[#DC2626] transition-colors hover:bg-red-100"
            >
              <LogOut className="h-4 w-4" /> Logout
            </button>
          </div>
        </aside>
      </div>
    </>
  )
}
