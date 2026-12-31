import { useAuthStore } from '@/store/auth-store'
import { useAccess } from '@/hooks/use-access'
import { UserRole } from '@/types'
import { DashboardHero } from '@/components/dashboard/dashboard-hero'
import { MissingLevelBanner } from '@/components/dashboard/missing-level-banner'
import { SuperAdminDashboard } from './super-admin-dashboard'
import { AdminDashboard } from './admin-dashboard'
import { ManagerDashboard } from './manager-dashboard'
import { StaffDashboard } from './staff-dashboard'

type DashboardKind = 'super' | 'org' | 'team' | 'own'

/** Until the access profile loads, the legacy role picks the closest dashboard. */
function legacyKind(role: UserRole): DashboardKind {
  if (role === UserRole.SUPER_ADMIN) return 'super'
  if (role === UserRole.ADMIN) return 'org'
  if (role === UserRole.MANAGER) return 'team'
  return 'own'
}

export function DashboardPage() {
  const user = useAuthStore((s) => s.user)
  const { me, orgWide, can } = useAccess()
  if (!user) return null

  // MD / system admin: the whole organization. Anyone with a team: that team. Everyone else: their own work.
  const kind: DashboardKind =
    user.role === UserRole.SUPER_ADMIN ? 'super' : !me ? legacyKind(user.role) : orgWide ? 'org' : can('team.view') ? 'team' : 'own'

  return (
    <div>
      <DashboardHero user={user} />
      {me && <MissingLevelBanner coveringFor={me.coveringFor ?? []} />}
      {kind === 'super' && <SuperAdminDashboard />}
      {kind === 'org' && <AdminDashboard />}
      {kind === 'team' && <ManagerDashboard />}
      {kind === 'own' && <StaffDashboard />}
    </div>
  )
}
