import { useMemo } from 'react'
import { Contact, Target, TrendingUp, UsersRound } from 'lucide-react'
import { Link } from '@tanstack/react-router'
import { useTeamSummary } from '@/hooks/queries/use-employees'
import { useLeads } from '@/hooks/queries/use-leads'
import { StatCard } from '@/components/dashboard/stat-card'
import { WorkloadBar } from '@/components/dashboard/workload-bar'
import { RecentLeadsTable } from '@/components/dashboard/recent-leads-table'
import { CheckInCard } from '@/components/attendance/check-in-card'
import { Card, CardBody, CardHeader } from '@/components/ui/card'
import { ButtonLink } from '@/components/ui/button-link'
import { PageLoader } from '@/components/ui/spinner'
import { Avatar } from '@/components/ui/avatar'
import { LeadTrendChart } from '@/components/dashboard/lead-trend-chart'
import { conversionRate, dailyCounts, periodChange } from '@/lib/lead-analytics'

export function ManagerDashboard() {
  const { data: team, isLoading: loadingTeam } = useTeamSummary()
  const { data: leads = [], isLoading: loadingLeads } = useLeads()

  const stats = useMemo(
    () => ({ rate: conversionRate(leads), week: periodChange(leads, 7), spark: dailyCounts(leads, 14) }),
    [leads],
  )

  if (loadingTeam || loadingLeads) return <PageLoader label="Loading your team overview…" />

  const members = team ?? []
  const maxLoad = Math.max(1, ...members.map((m) => m.activeLeadCount))
  const totalActiveLeads = members.reduce((sum, m) => sum + m.activeLeadCount, 0)
  const chartData = members.map((m) => ({ name: m.fullName.split(' ')[0], leads: m.activeLeadCount }))

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Leads"
          value={leads.length}
          icon={Contact}
          tone="brand"
          delay={0}
          change={stats.week.pct}
          trend={`${stats.week.current} this week`}
          sparkline={stats.spark}
          link={{ to: '/leads' }}
        />
        <StatCard label="Active (team)" value={totalActiveLeads} icon={TrendingUp} tone="violet" delay={0.05} trend="Being worked right now" link={{ to: '/leads' }} />
        <StatCard label="Team members" value={members.length} icon={UsersRound} tone="sky" delay={0.1} trend="Direct reports" link={{ to: '/team' }} />
        <StatCard label="Conversion" value={stats.rate} suffix="%" icon={Target} tone="emerald" delay={0.15} trend="Of all leads closed" link={{ to: '/leads', search: { status: 'CONVERTED' } }} />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <CheckInCard showAttendanceLink />
        <Card className="xl:col-span-2">
          <CardHeader title="Lead flow" subtitle="Leads coming in against conversions" />
          <CardBody>
            <LeadTrendChart leads={leads} />
          </CardBody>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
        <Card className="xl:col-span-2">
          <CardHeader title="Team workload" subtitle="Active leads per team member" />
          <CardBody>
            <WorkloadBar data={chartData} />
          </CardBody>
        </Card>

        <Card className="xl:col-span-3">
          <CardHeader
            title="Team"
            subtitle="Direct reports and their current load"
            action={
              <ButtonLink to="/team" variant="secondary" size="sm">
                Manage team
              </ButtonLink>
            }
          />
          <CardBody className="flex flex-col gap-1 p-3">
            {members.length === 0 && (
              <p className="px-2 py-6 text-center text-sm text-slate-400">No team members yet.</p>
            )}
            {members.map((m) => (
              <Link
                key={m.userId}
                to="/users/$userId"
                params={{ userId: m.userId }}
                className="group flex items-center gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-brand-50/60"
              >
                <Avatar firstName={m.fullName.split(' ')[0] ?? ''} lastName={m.fullName.split(' ')[1] ?? ''} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-800">{m.fullName}</p>
                  <p className="text-xs text-slate-400">{m.role}</p>
                </div>
                <div className="w-28 shrink-0 text-right text-xs text-slate-500">
                  <p className="font-semibold text-slate-700 tabular-nums">{m.activeLeadCount} active</p>
                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-brand-300 to-brand-600 transition-[width] duration-700"
                      style={{ width: `${(m.activeLeadCount / maxLoad) * 100}%` }}
                    />
                  </div>
                </div>
              </Link>
            ))}
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader
          title="Recent leads"
          subtitle="Latest leads across the organization"
          action={
            <ButtonLink to="/leads" variant="secondary" size="sm">
              View all leads
            </ButtonLink>
          }
        />
        <CardBody className="p-0 pt-4">
          <RecentLeadsTable leads={leads.slice(0, 6)} />
        </CardBody>
      </Card>
    </div>
  )
}
