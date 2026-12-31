import { useEffect, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { motion } from 'framer-motion'
import { ArrowUpRight } from 'lucide-react'
import { format } from 'date-fns'
import type { AuthUser } from '@/types'
import { useNavItems, useRoleLabel } from '@/hooks/use-nav-items'

const QUICK_LINKS = ['/leads', '/todo', '/messaging', '/organizations', '/reports', '/team']

function greeting(hour: number) {
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

/** The light-teal banner opening every dashboard: greeting, live clock and shortcuts. */
export function DashboardHero({ user }: { user: AuthUser }) {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000)
    return () => clearInterval(id)
  }, [])

  const { items: navItems } = useNavItems()
  const roleLabel = useRoleLabel()
  const shortcuts = navItems
    .filter((item) => QUICK_LINKS.includes(item.to))
    .sort((a, b) => QUICK_LINKS.indexOf(a.to) - QUICK_LINKS.indexOf(b.to))
    .slice(0, 3)

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className="mb-6 rounded-2xl border border-brand-100 bg-gradient-to-br from-brand-50 via-brand-50 to-surface px-6 py-6 sm:px-8 sm:py-7"
    >
      <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <div className="max-w-xl">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-surface px-2.5 py-1 font-medium text-brand-700 ring-1 ring-inset ring-brand-200">
              <span className="size-1.5 rounded-full bg-brand-500" />
              {roleLabel.label}
            </span>
            <span>{format(now, 'EEEE, d MMMM')}</span>
            <span className="text-slate-300">•</span>
            <span className="tabular-nums">{format(now, 'h:mm a')}</span>
          </div>
          <h2 className="mt-3 text-3xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-4xl">
            {greeting(now.getHours())}, <span className="text-brand-600">{user.firstName}</span>
          </h2>
          <p className="mt-2 text-sm text-slate-600">Here’s what’s happening across your team today.</p>
        </div>

        {shortcuts.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {shortcuts.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="group inline-flex items-center gap-2 rounded-xl bg-surface px-3.5 py-2.5 text-sm font-medium text-slate-700 ring-1 ring-inset ring-brand-200 transition-colors hover:bg-brand-50 hover:text-brand-700"
              >
                <item.icon className="size-4 text-brand-600" />
                {item.label}
                <ArrowUpRight className="size-3.5 opacity-50 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </Link>
            ))}
          </div>
        )}
      </div>
    </motion.section>
  )
}
