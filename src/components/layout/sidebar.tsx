import { Link, useRouterState } from '@tanstack/react-router'
import { motion } from 'framer-motion'
import { LogOut } from 'lucide-react'
import { APP_NAME, APP_SUBTITLE } from '@/lib/constants'
import { useNavItems, useRoleLabel } from '@/hooks/use-nav-items'
import { useAuthStore } from '@/store/auth-store'
import { useLogout } from '@/hooks/use-auth'
import { useNavDots } from '@/hooks/use-nav-dots'
import { useApprovalsInboxCount } from '@/hooks/queries/use-people'
import { Avatar } from '@/components/ui/avatar'
import { BrandMark } from '@/components/ui/brand-logo'
import { cn } from '@/lib/utils'
import { NavDot } from './nav-dot'

export function Sidebar() {
  const user = useAuthStore((s) => s.user)
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const logout = useLogout()
  const hasDot = useNavDots()
  const { items } = useNavItems()
  const roleLabel = useRoleLabel()
  const showsApprovals = items.some((i) => i.to === '/approvals')
  const { data: approvalsWaiting = 0 } = useApprovalsInboxCount(showsApprovals)

  if (!user) return null

  return (
    <aside className="sticky top-0 hidden h-dvh w-[16.5rem] shrink-0 flex-col border-r border-slate-200 bg-surface lg:flex">
      <div className="flex h-16 items-center gap-3 border-b border-slate-200 px-5">
        <BrandMark className="size-9 shadow-none ring-slate-200" />
        <div className="min-w-0">
          <p className="truncate font-display text-[15px] font-bold leading-tight tracking-tight text-slate-900">
            {APP_NAME} <span className="text-brand-600">CRM</span>
          </p>
          <p className="truncate text-[11px] leading-tight text-slate-500">{APP_SUBTITLE}</p>
        </div>
      </div>

      <nav className="scrollbar-thin flex-1 overflow-y-auto px-3 py-4">
        <ul className="flex flex-col gap-0.5">
          {items.map((item) => {
            const active = pathname === item.to || pathname.startsWith(`${item.to}/`)
            return (
              <li key={item.to}>
                <Link
                  to={item.to}
                  className={cn(
                    'relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                    active ? 'text-brand-700' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="sidebar-active"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      className="absolute inset-0 rounded-lg bg-brand-50 ring-1 ring-inset ring-brand-200/70"
                    />
                  )}
                  <item.icon className={cn('relative size-[18px]', active ? 'text-brand-600' : 'text-slate-400')} />
                  <span className="relative">{item.label}</span>
                  {item.to === '/approvals' && approvalsWaiting > 0 ? (
                    <span className="relative ml-auto rounded-full bg-brand-600 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">
                      {approvalsWaiting}
                    </span>
                  ) : (
                    /* Opening the page itself clears the dot. */
                    hasDot(item.to) && pathname !== item.to && <NavDot className="relative ml-auto" />
                  )}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>

      <div className="border-t border-slate-200 p-3">
        <div className="flex items-center gap-3 rounded-xl bg-slate-50 px-2.5 py-2.5">
          <Avatar firstName={user.firstName} lastName={user.lastName} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-slate-900">
              {user.firstName} {user.lastName}
            </p>
            <p className="truncate text-xs text-slate-500">
              {roleLabel.label}
              {roleLabel.isSystemAdmin && <span className="ml-1 font-medium text-brand-700">· System admin</span>}
            </p>
          </div>
          <button
            onClick={() => logout.mutate()}
            title="Sign out"
            className="flex size-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
          >
            <LogOut className="size-4" />
          </button>
        </div>
      </div>
    </aside>
  )
}
