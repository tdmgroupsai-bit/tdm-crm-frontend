import { useAuthStore } from '@/store/auth-store'
import { useAccess } from '@/hooks/use-access'
import { isMobilePrimary, navItemsFor, type NavContext, type NavItem } from '@/lib/nav-config'
import { ROLE_LABELS } from '@/lib/constants'
import { UserRole } from '@/types'

/** The context nav visibility is decided from, for the signed-in person. */
export function useNavContext(): NavContext | null {
  const user = useAuthStore((s) => s.user)
  const access = useAccess()
  if (!user) return null
  const isSuperAdmin = user.role === UserRole.SUPER_ADMIN
  return {
    role: user.role,
    isSuperAdmin,
    isMember: !isSuperAdmin,
    can: access.can,
    orgWide: access.orgWide,
  }
}

/** The nav items the signed-in person sees, and which go in the mobile bottom bar. */
export function useNavItems(): { items: NavItem[]; primary: NavItem[] } {
  const ctx = useNavContext()
  if (!ctx) return { items: [], primary: [] }
  const items = navItemsFor(ctx)
  return { items, primary: items.filter((i) => isMobilePrimary(i, ctx)) }
}

/**
 * How to label the signed-in person: their designation (e.g. "Regional Sales
 * Head"), falling back to the legacy role until it has loaded.
 */
export function useRoleLabel(): { label: string; isSystemAdmin: boolean } {
  const user = useAuthStore((s) => s.user)
  const { me, isSystemAdmin } = useAccess()
  if (!user) return { label: '', isSystemAdmin: false }
  return { label: me?.designationName ?? ROLE_LABELS[user.role], isSystemAdmin }
}
