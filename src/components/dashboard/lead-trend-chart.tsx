import { useMemo, useState } from 'react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { Lead } from '@/types'
import { leadTrend } from '@/lib/lead-analytics'
import { CHART, tooltipStyle } from '@/lib/chart-theme'
import { cn } from '@/lib/utils'

const RANGES = [
  { days: 7, label: '7D' },
  { days: 14, label: '14D' },
  { days: 30, label: '30D' },
] as const

/** Leads in vs. conversions per day, with a range switcher. */
export function LeadTrendChart({ leads }: { leads: Lead[] }) {
  const [days, setDays] = useState<number>(14)
  const data = useMemo(() => leadTrend(leads, days), [leads, days])
  const totalIn = data.reduce((s, p) => s + p.leads, 0)
  const totalWon = data.reduce((s, p) => s + p.converted, 0)

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-5">
          <Legend color={CHART.brand[500]} label="Leads in" value={totalIn} />
          <Legend color={CHART.sparkDeep} label="Converted" value={totalWon} />
        </div>
        <div className="flex gap-0.5 rounded-lg bg-slate-100 p-0.5">
          {RANGES.map((r) => (
            <button
              key={r.days}
              type="button"
              onClick={() => setDays(r.days)}
              className={cn(
                'rounded-md px-2.5 py-1 font-mono text-[11px] font-medium transition-all',
                days === r.days ? 'bg-surface text-brand-700 shadow-sm' : 'text-slate-500 hover:text-slate-700',
              )}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="trend-leads" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={CHART.brand[400]} stopOpacity={0.45} />
                <stop offset="100%" stopColor={CHART.brand[400]} stopOpacity={0} />
              </linearGradient>
              <linearGradient id="trend-won" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={CHART.sparkDeep} stopOpacity={0.5} />
                <stop offset="100%" stopColor={CHART.sparkDeep} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke={CHART.grid} strokeDasharray="4 4" />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 11, fill: CHART.axis }}
              axisLine={false}
              tickLine={false}
              interval="preserveStartEnd"
              minTickGap={16}
            />
            <YAxis tick={{ fontSize: 11, fill: CHART.axis }} axisLine={false} tickLine={false} allowDecimals={false} />
            <Tooltip
              contentStyle={tooltipStyle}
              cursor={{ stroke: CHART.brand[300], strokeWidth: 1, strokeDasharray: '4 4' }}
            />
            <Area
              type="monotone"
              dataKey="leads"
              name="Leads in"
              stroke={CHART.brand[500]}
              strokeWidth={2.5}
              fill="url(#trend-leads)"
              activeDot={{ r: 5, strokeWidth: 3, stroke: CHART.surface, fill: CHART.brand[500] }}
              animationDuration={1000}
            />
            <Area
              type="monotone"
              dataKey="converted"
              name="Converted"
              stroke={CHART.sparkDeep}
              strokeWidth={2.5}
              fill="url(#trend-won)"
              activeDot={{ r: 5, strokeWidth: 3, stroke: CHART.surface, fill: CHART.sparkDeep }}
              animationDuration={1200}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

function Legend({ color, label, value }: { color: string; label: string; value: number }) {
  return (
    <div className="flex items-center gap-2">
      <span className="h-2.5 w-5 rounded-full" style={{ backgroundColor: color }} />
      <div className="leading-tight">
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-slate-400">{label}</p>
        <p className="font-display text-lg font-extrabold text-slate-900 tabular-nums">{value}</p>
      </div>
    </div>
  )
}
