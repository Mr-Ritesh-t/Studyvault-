import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Bell, CheckCheck } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '@/contexts/AuthContext'
import { fetchNotifications, markAllNotificationsRead, markNotificationRead } from '@/services/studyVaultService'
import { EmptyState } from '@/components/shared/EmptyState'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { cn, formatRelativeTime } from '@/utils'

export function NotificationsPage() {
  const { user } = useAuth()
  const queryClient = useQueryClient()

  const { data: notifications = [], isLoading } = useQuery({
    queryKey: ['notifications', user?.id],
    queryFn: () => fetchNotifications(user!.id),
    enabled: Boolean(user?.id),
  })

  const markOne = useMutation({
    mutationFn: markNotificationRead,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  })

  const markAll = useMutation({
    mutationFn: () => markAllNotificationsRead(user!.id),
    onSuccess: () => {
      toast.success('All notifications marked as read')
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
    },
  })

  const unread = notifications.filter((n) => !n.is_read).length

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#171717]">Notifications</h1>
          <p className="text-sm text-[#737373]">Stay updated on newly uploaded notes and request updates.</p>
        </div>
        {unread > 0 && (
          <Button variant="outline" size="sm" onClick={() => markAll.mutate()}>
            <CheckCheck className="h-4 w-4" /> Mark all as read
          </Button>
        )}
      </div>

      {isLoading ? (
        <Card className="p-8 text-center text-sm text-[#737373]">Loading notifications...</Card>
      ) : notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="You're all caught up"
          description="Notifications about new notes and your requests will appear here."
        />
      ) : (
        <div className="space-y-2.5">
          {notifications.map((n) => (
            <Card
              key={n.id}
              onClick={() => !n.is_read && markOne.mutate(n.id)}
              className={cn(
                'flex cursor-pointer items-start gap-3.5 p-4 transition-colors',
                !n.is_read ? 'border-[#15803D]/30 bg-[#F3F7F4]/70' : 'bg-white'
              )}
            >
              <div className={cn('mt-1 h-2.5 w-2.5 shrink-0 rounded-full', n.is_read ? 'bg-[#E5E7EB]' : 'bg-[#15803D]')} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-[#171717]">{n.title}</p>
                  <span className="shrink-0 text-[11px] text-[#737373]">{formatRelativeTime(n.created_at)}</span>
                </div>
                <p className="mt-1 text-xs text-[#737373]">{n.message}</p>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
