import { useNavigate } from 'react-router-dom'
import { LogOut, Mail, ShieldCheck, User } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { formatDate, getInitials } from '@/utils'

export function ProfilePage() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()

  const handleLogout = async () => {
    await signOut()
    navigate('/login')
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#171717]">Profile</h1>
        <p className="text-sm text-[#737373]">Manage your StudyVault account details.</p>
      </div>

      <Card className="p-6">
        <div className="flex flex-col items-center gap-4 sm:flex-row">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#15803D] text-xl font-bold text-white">
            {getInitials(user?.full_name ?? 'ST')}
          </div>
          <div className="text-center sm:text-left">
            <h2 className="text-lg font-bold text-[#171717]">{user?.full_name}</h2>
            <p className="text-sm text-[#737373]">{user?.email}</p>
            <Badge className="mt-2 capitalize">{user?.role}</Badge>
          </div>
        </div>

        <div className="mt-6 divide-y divide-[#E5E7EB] border-t border-[#E5E7EB]">
          <div className="flex items-center justify-between py-3.5 text-sm">
            <span className="flex items-center gap-2 text-[#737373]"><User className="h-4 w-4" /> Full Name</span>
            <span className="font-medium text-[#171717]">{user?.full_name}</span>
          </div>
          <div className="flex items-center justify-between py-3.5 text-sm">
            <span className="flex items-center gap-2 text-[#737373]"><Mail className="h-4 w-4" /> Email</span>
            <span className="font-medium text-[#171717]">{user?.email}</span>
          </div>
          <div className="flex items-center justify-between py-3.5 text-sm">
            <span className="flex items-center gap-2 text-[#737373]"><ShieldCheck className="h-4 w-4" /> Joined</span>
            <span className="font-medium text-[#171717]">{user?.created_at ? formatDate(user.created_at) : '-'}</span>
          </div>
        </div>

        <Button variant="destructive" className="mt-6 w-full sm:w-auto" onClick={handleLogout}>
          <LogOut className="h-4 w-4" /> Logout
        </Button>
      </Card>
    </div>
  )
}
