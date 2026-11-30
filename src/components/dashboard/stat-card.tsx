import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { ArrowDownRight, ArrowUpRight } from 'lucide-react'
import { Link, type LinkComponentProps } from '@tanstack/react-router'
import { motion } from 'framer-motion'
import { Area, AreaChart, ResponsiveContainer } from 'recharts'
import { useCountUp } from '@/hooks/use-count-up'
import { cn } from '@/lib/utils'

type Tone = 'brand' | 'amber' | 'violet' | 'rose' | 'sky' | 'emerald'

const TONES: Record<Tone, { tile: string; hex: string }> = {
  brand: { tile: 'bg-brand-50 text-brand-600', hex: '#009b96' },
  amber: { tile: 'bg-amber-50 text-amber-600', hex: '#f59e0b' },
  violet: { tile: 'bg-violet-50 text-violet-600', hex: '#7c83f2' },
  rose: { tile: 'bg-rose-50 text-rose-600', hex: '#f2617a' },
  sky: { tile: 'bg-sky-50 text-sky-600', hex: '#0ea5e9' },
  emerald: { tile: 'bg-emerald-50 text-emerald-600', hex: '#22c55e' },
}

function AnimatedNumber({ value }: { value: number }) {
  return <>{useCountUp(value).toLocaleString('en-IN')}</>
}

export function StatCard({
  label,
  value,
  icon: Icon,
  tone = 'brand',
  trend,
  change,
  sparkline,
  suffix,
  delay = 0,
  link,
}: {
  label: string
  value: ReactNode
  icon: LucideIcon
  tone?: Tone
  trend?: string
  /** Percent change against the previous period; null when there's nothing to compare with. */
  change?: number | null
  /** Small series drawn behind the card's footer. */
  sparkline?: number[]
  suffix?: string
  delay?: number
  /** Makes the whole card a link to the page behind the number. */
  link?: LinkComponentProps
}) {
  const t = TONES[tone]
  const gradientId = `spark-${tone}-${label.replace(/\W/g, '')}`

  const content = (
    <div className="relative">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-slate-400">{label}</p>
          <p className="mt-2 font-display text-3xl font-extrabold tracking-tight text-slate-900 tabular-nums">
            {typeof value === 'number' ? <AnimatedNumber value={value} /> : value}
            {suffix && <span className="ml-0.5 text-lg font-bold text-slate-400">{suffix}</span>}
          </p>
        </div>
        <div
          className={cn(
            'flex size-11 shrink-0 items-center justify-center rounded-xl',
            t.tile,
          )}
        >
          <Icon className="size-5" />
        </div>
      </div>

      {(trend || change !== undefined) && (
        <div className="mt-2 flex items-center gap-2 text-xs">
          {change !== undefined && change !== null && (
            <span
              className={cn(
                'inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-semibold',
                change >= 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700',
              )}
            >
              {change >= 0 ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />}
              {Math.abs(change)}%
            </span>
          )}
          {trend && <span className="truncate text-slate-400">{trend}</span>}
        </div>
      )}

      {sparkline && sparkline.length > 1 && (
        <div className="-mx-5 -mb-5 mt-3 h-12">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={sparkline.map((v, i) => ({ i, v }))} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={t.hex} stopOpacity={0.35} />
                  <stop offset="100%" stopColor={t.hex} stopOpacity={0} />
                </linearGradient>
              </defs>
              <Area
                type="monotone"
                dataKey="v"
                stroke={t.hex}
                strokeWidth={2}
                fill={`url(#${gradientId})`}
                isAnimationActive
                animationDuration={900}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  )

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay, ease: [0.16, 1, 0.3, 1] }}
      className={cn(
        'group relative overflow-hidden rounded-2xl border border-slate-200 bg-surface shadow-[0_1px_2px_rgb(0_51_51/0.04)] transition-colors duration-200',
        link && 'hover:border-brand-300',
        !link && 'p-5',
      )}
    >
      {link ? (
        <Link
          {...link}
          className="relative block rounded-2xl p-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
        >
          {content}
        </Link>
      ) : (
        content
      )}
    </motion.div>
  )
}
