import type { ReactNode } from 'react'
import { motion } from 'framer-motion'
import { APP_NAME } from '@/lib/constants'
import { BrandMark } from '@/components/ui/brand-logo'
import { ThemeToggle } from '@/components/ui/theme-toggle'

export function AuthPageShell({
  title,
  description,
  children,
}: {
  title: string
  description: string
  children: ReactNode
}) {
  return (
    <div className="relative flex min-h-dvh items-center justify-center app-canvas px-6 py-10">
      <ThemeToggle className="absolute right-4 top-4" />
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-sm"
      >
        <div className="mb-8 flex items-center gap-3">
          <BrandMark className="size-11" />
          <p className="font-display text-lg font-bold text-slate-900">
            {APP_NAME} <span className="text-brand-600">CRM</span>
          </p>
        </div>

        <h2 className="text-3xl font-extrabold tracking-tight text-slate-900">{title}</h2>
        <p className="mt-1 text-sm text-slate-500">{description}</p>

        <div className="mt-8">{children}</div>
      </motion.div>
    </div>
  )
}
