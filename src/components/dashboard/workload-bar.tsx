import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { CHART, tooltipStyle } from '@/lib/chart-theme'

export function WorkloadBar({ data }: { data: { name: string; leads: number }[] }) {
  if (data.length === 0) {
    return (
      <div className="flex h-52 items-center justify-center text-sm text-slate-400">
        No team members yet
      </div>
    )
  }

  return (
    <div className="h-60 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="workload-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={CHART.brand[400]} />
              <stop offset="100%" stopColor={CHART.brand[700]} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke={CHART.grid} strokeDasharray="4 4" />
          <XAxis dataKey="name" tick={{ fontSize: 11, fill: CHART.axis }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 11, fill: CHART.axis }} axisLine={false} tickLine={false} allowDecimals={false} />
          <Tooltip cursor={{ fill: CHART.cursor, radius: 8 }} contentStyle={tooltipStyle} />
          <Bar
            dataKey="leads"
            name="Active leads"
            fill="url(#workload-fill)"
            radius={[8, 8, 2, 2]}
            maxBarSize={40}
            animationDuration={900}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
