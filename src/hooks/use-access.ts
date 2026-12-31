import { useQuery } from '@tanstack/react-query'
import { peopleApi } from '@/api/people.api'
import { useAuthStore } from '@/store/auth-store'
import type { Me, Permission } from '@/types/access'
import { UserRole } from '@/types'

export const ACCESS_QUERY_KEY = ['people', 'me'] as const

/**
 * The signed-in person's designation and permissions (GET /people/me).
 * Refreshed every minute so a promotion or team move shows up without
 * signing out. Super Admins have no organization access profile.
 */
export function useMe() {
  const user = useAuthStore((s) => s.user)
  return useQuery({
    queryKey: ACCESS_QUERY_KEY,
    queryFn: peopleApi.me,
    enabled: !!user && user.role !== UserRole.SUPER_ADMIN,
    staleTime: 30_000,
    refetchInterval: 60_000,
  })
}

export interface Access {
  me: Me | undefined
  isLoading: boolean
  /** True when the person holds the permission (a system admin holds all of them). */
  can: (permission: Permission) => boolean
  isSystemAdmin: boolean
  /** MD / system admin: acts on the whole organization. */
  orgWide: boolean
  designationCode: string | null
  level: number | null
}

/**
 * Permission checks for the UI: hide what someone may not use rather than
 * showing it and refusing. The backend enforces the same rules.
 */
export function useAccess(): Access {
  const role = useAuthStore((s) => s.user?.role)
  const { data: me, isLoading } = useMe()
  const isSuperAdmin = role === UserRole.SUPER_ADMIN
  return {
    me,
    isLoading,
    can: (permission) => isSuperAdmin || !!me?.permissions.includes(permission),
    isSystemAdmin: !!me?.isSystemAdmin,
    orgWide: isSuperAdmin || !!me?.orgWide,
    designationCode: me?.designationCode ?? null,
    level: me?.level ?? null,
  }
}
