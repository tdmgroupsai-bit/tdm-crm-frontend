import { PolarAngleAxis, RadialBar, RadialBarChart, ResponsiveContainer } from 'recharts'
import { useCountUp } from '@/hooks/use-count-up'
import { CHART } from '@/lib/chart-theme'

/** A radial gauge for a 0–100 rate, with supporting figures underneath. */
export function ConversionGauge({
  rate,
  stats,
  label = 'Conversion rate',
}: {
  rate: number
  stats: { label: string; value: number | string }[]
  label?: string
}) {
  const shown = useCountUp(rate)

  return (
    <div className="flex flex-col items-center">
      <div className="relative h-48 w-full max-w-[16rem]">
        <ResponsiveContainer width="100%" height="100%">
          <RadialBarChart
            data={[{ value: rate }]}
            innerRadius="74%"
            outerRadius="100%"
            startAngle={220}
            endAngle={-40}
            barSize={16}
          >
            <defs>
              <linearGradient id="gauge-fill" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor={CHART.brand[600]} />
                <stop offset="70%" stopColor={CHART.brand[400]} />
                <stop offset="100%" stopColor={CHART.sparkDeep} />
              </linearGradient>
            </defs>
            <PolarAngleAxis type="number" domain={[0, 100]} tick={false} angleAxisId={0} />
            <RadialBar
              dataKey="value"
              cornerRadius={10}
              fill="url(#gauge-fill)"
              background={{ fill: 'var(--color-slate-100)' }}
              animationDuration={1100}
            />
          </RadialBarChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pt-2">
          <span className="font-display text-4xl font-extrabold tracking-tight text-slate-900 tabular-nums">
            {shown}
            <span className="text-xl text-slate-400">%</span>
          </span>
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-slate-400">{label}</span>
        </div>
      </div>
      <div className="mt-1 grid w-full grid-cols-3 divide-x divide-slate-100 rounded-xl bg-slate-50/80 py-3 ring-1 ring-inset ring-slate-100">
        {stats.map((s) => (
          <div key={s.label} className="px-2 text-center">
            <p className="font-display text-lg font-extrabold text-slate-900 tabular-nums">{s.value}</p>
            <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">{s.label}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
