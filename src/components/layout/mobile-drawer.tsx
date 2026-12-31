import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Link } from '@tanstack/react-router'
import { LogOut, X } from 'lucide-react'
import { APP_NAME } from '@/lib/constants'
import { useNavItems, useRoleLabel } from '@/hooks/use-nav-items'
import { useAuthStore } from '@/store/auth-store'
import { useLogout } from '@/hooks/use-auth'
import { useNavDots } from '@/hooks/use-nav-dots'
import { Avatar } from '@/components/ui/avatar'
import { BrandMark } from '@/components/ui/brand-logo'
import { NavDot } from './nav-dot'

export function MobileDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const user = useAuthStore((s) => s.user)
  const logout = useLogout()
  const hasDot = useNavDots()
  const { items } = useNavItems()
  const roleLabel = useRoleLabel()
  if (!user) return null

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-[#001d1e]/50 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'tween', duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="safe-top safe-bottom absolute right-0 top-0 flex h-full w-72 flex-col bg-surface shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-4">
              <div className="flex items-center gap-2">
                <BrandMark className="size-9 rounded-lg p-1 shadow-none ring-slate-200" />
                <span className="font-display text-sm font-bold text-slate-900">
                  {APP_NAME} <span className="text-brand-600">CRM</span>
                </span>
              </div>
              <button onClick={onClose} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100">
                <X className="size-5" />
              </button>
            </div>

            <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-4">
              <Avatar firstName={user.firstName} lastName={user.lastName} size="lg" />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-900">
                  {user.firstName} {user.lastName}
                </p>
                <p className="truncate text-xs text-slate-500">{roleLabel.label}
                  {roleLabel.isSystemAdmin && <span className="ml-1 font-medium text-brand-700">· System admin</span>}</p>
              </div>
            </div>

            <nav className="scrollbar-thin flex-1 overflow-y-auto px-3 py-3">
              <ul className="flex flex-col gap-0.5">
                {items.map((item) => (
                  <li key={item.to}>
                    <Link
                      to={item.to}
                      onClick={onClose}
                      className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                      activeProps={{ className: 'bg-brand-50 !text-brand-700 ring-1 ring-inset ring-brand-200/70' }}
                    >
                      <item.icon className="size-[18px]" />
                      {item.label}
                      {hasDot(item.to) && <NavDot className="ml-auto" />}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            <div className="border-t border-slate-200 p-3">
              <button
                onClick={() => logout.mutate()}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-rose-600 hover:bg-rose-50"
              >
                <LogOut className="size-[18px]" />
                Sign out
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
