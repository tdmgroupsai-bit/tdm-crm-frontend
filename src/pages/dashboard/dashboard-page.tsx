import { useAuthStore } from '@/store/auth-store'
import { UserRole } from '@/types'
import { DashboardHero } from '@/components/dashboard/dashboard-hero'
import { SuperAdminDashboard } from './super-admin-dashboard'
import { AdminDashboard } from './admin-dashboard'
import { ManagerDashboard } from './manager-dashboard'
import { StaffDashboard } from './staff-dashboard'

export function DashboardPage() {
  const user = useAuthStore((s) => s.user)
  if (!user) return null

  return (
    <div>
      <DashboardHero user={user} />
      {user.role === UserRole.SUPER_ADMIN && <SuperAdminDashboard />}
      {user.role === UserRole.ADMIN && <AdminDashboard />}
      {user.role === UserRole.MANAGER && <ManagerDashboard />}
      {(user.role === UserRole.PRESALES ||
        user.role === UserRole.POSTSALES ||
        user.role === UserRole.AGENT) && <StaffDashboard />}
    </div>
  )
}
