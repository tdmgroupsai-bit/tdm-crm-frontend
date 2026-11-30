import { format, startOfDay, subDays } from 'date-fns'
import type { Lead } from '@/types'
import { formatEnumLabel } from '@/lib/utils'

/** When a lead reached us: the platform's own timestamp if it sent one. */
function arrivedAt(lead: Lead): Date {
  return new Date(lead.receivedAt ?? lead.createdAt)
}

export interface TrendPoint {
  date: string
  label: string
  leads: number
  converted: number
}

/** Leads received and converted per day over the last `days` days, oldest first. */
export function leadTrend(leads: Lead[], days = 14): TrendPoint[] {
  const today = startOfDay(new Date())
  const points: TrendPoint[] = []
  const index = new Map<string, TrendPoint>()
  for (let i = days - 1; i >= 0; i--) {
    const d = subDays(today, i)
    const key = format(d, 'yyyy-MM-dd')
    const point = { date: key, label: format(d, 'd MMM'), leads: 0, converted: 0 }
    points.push(point)
    index.set(key, point)
  }
  for (const lead of leads) {
    const p = index.get(format(arrivedAt(lead), 'yyyy-MM-dd'))
    if (p) p.leads += 1
    if (lead.convertedAt) {
      const c = index.get(format(new Date(lead.convertedAt), 'yyyy-MM-dd'))
      if (c) c.converted += 1
    }
  }
  return points
}

/** Leads in the last `days` days against the `days` before that, as a % change. */
export function periodChange(leads: Lead[], days = 7): { current: number; previous: number; pct: number | null } {
  const now = Date.now()
  const span = days * 86_400_000
  let current = 0
  let previous = 0
  for (const lead of leads) {
    const age = now - arrivedAt(lead).getTime()
    if (age < span) current += 1
    else if (age < span * 2) previous += 1
  }
  const pct = previous === 0 ? (current > 0 ? null : 0) : Math.round(((current - previous) / previous) * 100)
  return { current, previous, pct }
}

/** Top sources by lead count; the rest fold into "Other". */
export function sourceBreakdown(leads: Lead[], top = 6): { name: string; value: number }[] {
  const counts = new Map<string, number>()
  for (const lead of leads) counts.set(lead.source, (counts.get(lead.source) ?? 0) + 1)
  const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1])
  const head = sorted.slice(0, top).map(([source, value]) => ({ name: formatEnumLabel(source), value }))
  const rest = sorted.slice(top).reduce((sum, [, v]) => sum + v, 0)
  return rest > 0 ? [...head, { name: 'Other', value: rest }] : head
}

export function statusBreakdown(leads: Lead[]): Record<string, number> {
  const acc: Record<string, number> = {}
  for (const lead of leads) acc[lead.status] = (acc[lead.status] ?? 0) + 1
  return acc
}

/** Share of all leads that converted, as a whole percent. */
export function conversionRate(leads: Lead[]): number {
  if (leads.length === 0) return 0
  const converted = leads.filter((l) => l.status === 'CONVERTED').length
  return Math.round((converted / leads.length) * 100)
}

/** Daily lead counts for the last `days` days, for stat-card sparklines. */
export function dailyCounts(leads: Lead[], days = 14): number[] {
  return leadTrend(leads, days).map((p) => p.leads)
}
