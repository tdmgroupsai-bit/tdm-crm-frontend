import { useMemo } from 'react'
import { motion } from 'framer-motion'
import type { Lead } from '@/types'
import { sourceBreakdown } from '@/lib/lead-analytics'
import { SERIES_HEX } from '@/lib/chart-theme'

/** Where leads come from: ranked bars that fill in on load. */
export function LeadSourceChart({ leads }: { leads: Lead[] }) {
  const data = useMemo(() => sourceBreakdown(leads), [leads])
  const max = Math.max(1, ...data.map((d) => d.value))
  const total = data.reduce((s, d) => s + d.value, 0)

  if (data.length === 0) {
    return <div className="flex h-52 items-center justify-center text-sm text-slate-400">No lead sources yet</div>
  }

  return (
    <div className="flex flex-col gap-3.5">
      {data.map((d, i) => {
        const color = SERIES_HEX[i % SERIES_HEX.length]
        return (
          <div key={d.name} className="group">
            <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
              <span className="flex min-w-0 items-center gap-2">
                <span className="font-mono text-[10px] text-slate-400">{String(i + 1).padStart(2, '0')}</span>
                <span className="truncate font-medium text-slate-700">{d.name}</span>
              </span>
              <span className="shrink-0 tabular-nums">
                <span className="font-semibold text-slate-900">{d.value}</span>
                <span className="ml-1.5 text-xs text-slate-400">{Math.round((d.value / total) * 100)}%</span>
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${(d.value / max) * 100}%` }}
                transition={{ duration: 0.8, delay: 0.1 + i * 0.07, ease: [0.16, 1, 0.3, 1] }}
                className="h-full rounded-full transition-[filter] group-hover:brightness-110"
                style={{ background: `linear-gradient(90deg, ${color}99, ${color})` }}
              />
            </div>
          </div>
        )
      })}
    </div>
  )
}
