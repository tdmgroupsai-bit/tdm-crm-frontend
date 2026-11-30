import { useState } from 'react'
import { Cell, Pie, PieChart, ResponsiveContainer, Sector, Tooltip, type PieSectorDataItem } from 'recharts'
import { formatEnumLabel } from '@/lib/utils'
import { CHART, LEAD_STATUS_HEX, tooltipStyle } from '@/lib/chart-theme'
import { cn } from '@/lib/utils'

/** The hovered slice grows outward so it reads as "picked up". */
function ActiveSlice(props: PieSectorDataItem) {
  const { cx, cy, innerRadius, outerRadius = 0, startAngle, endAngle, fill } = props
  return (
    <g>
      <Sector
        cx={cx}
        cy={cy}
        innerRadius={innerRadius}
        outerRadius={outerRadius + 6}
        startAngle={startAngle}
        endAngle={endAngle}
        fill={fill}
        cornerRadius={6}
      />
      <Sector
        cx={cx}
        cy={cy}
        innerRadius={outerRadius + 9}
        outerRadius={outerRadius + 11}
        startAngle={startAngle}
        endAngle={endAngle}
        fill={fill}
        opacity={0.4}
      />
    </g>
  )
}

export function StatusDonut({
  data,
  onStatusClick,
  colors = LEAD_STATUS_HEX,
  centerLabel = 'total',
}: {
  data: Record<string, number>
  /** Called with the status of the slice or legend row that was clicked. */
  onStatusClick?: (status: string) => void
  colors?: Record<string, string>
  centerLabel?: string
}) {
  const [active, setActive] = useState<number | undefined>(undefined)
  const entries = Object.entries(data).filter(([, v]) => v > 0)
  const total = entries.reduce((sum, [, v]) => sum + v, 0)

  if (total === 0) {
    return (
      <div className="flex h-52 flex-col items-center justify-center gap-2 text-sm text-slate-400">
        <div className="size-24 rounded-full border-[10px] border-dashed border-slate-200" />
        No data yet
      </div>
    )
  }

  const chartData = entries.map(([status, value]) => ({ name: formatEnumLabel(status), value, status }))
  const focused = active !== undefined ? chartData[active] : undefined

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row">
      <div className="relative size-52 shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={chartData}
              dataKey="value"
              nameKey="name"
              innerRadius={62}
              outerRadius={86}
              paddingAngle={3}
              cornerRadius={6}
              strokeWidth={0}
              activeShape={ActiveSlice}
              onMouseEnter={(_, index) => setActive(index)}
              onMouseLeave={() => setActive(undefined)}
              onClick={onStatusClick ? (_slice, index) => onStatusClick(chartData[index].status) : undefined}
              className={onStatusClick ? 'cursor-pointer outline-none' : 'outline-none'}
              animationDuration={900}
            >
              {chartData.map((entry) => (
                <Cell key={entry.status} fill={colors[entry.status] ?? CHART.muted} />
              ))}
            </Pie>
            <Tooltip contentStyle={tooltipStyle} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-display text-3xl font-extrabold tracking-tight text-slate-900 tabular-nums">
            {focused ? focused.value : total}
          </span>
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-slate-400">
            {focused ? focused.name : centerLabel}
          </span>
        </div>
      </div>
      <div className="flex w-full flex-1 flex-col gap-1.5">
        {chartData.map((entry, i) => {
          const color = colors[entry.status] ?? CHART.muted
          const pct = Math.round((entry.value / total) * 100)
          const row = (
            <>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="size-2.5 rounded-full" style={{ backgroundColor: color, boxShadow: `0 0 0 3px ${color}22` }} />
                  <span className="text-slate-600">{entry.name}</span>
                </div>
                <span className="tabular-nums">
                  <span className="font-semibold text-slate-800">{entry.value}</span>
                  <span className="ml-1.5 text-xs text-slate-400">{pct}%</span>
                </span>
              </div>
              <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-slate-100">
                <div className="h-full rounded-full transition-[width] duration-700" style={{ width: `${pct}%`, backgroundColor: color }} />
              </div>
            </>
          )
          const rowClass = cn(
            '-mx-2 rounded-lg px-2 py-1.5 text-left text-sm transition-colors',
            active === i && 'bg-slate-50',
          )
          return onStatusClick ? (
            <button
              key={entry.status}
              type="button"
              onClick={() => onStatusClick(entry.status)}
              onMouseEnter={() => setActive(i)}
              onMouseLeave={() => setActive(undefined)}
              title={`See ${entry.name.toLowerCase()} leads`}
              className={cn(rowClass, 'hover:bg-slate-50')}
            >
              {row}
            </button>
          ) : (
            <div
              key={entry.status}
              className={rowClass}
              onMouseEnter={() => setActive(i)}
              onMouseLeave={() => setActive(undefined)}
            >
              {row}
            </div>
          )
        })}
      </div>
    </div>
  )
}
