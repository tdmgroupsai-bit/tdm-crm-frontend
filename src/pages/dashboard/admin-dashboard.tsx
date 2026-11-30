import { useMemo } from 'react'
import { FolderKanban, UserCog, Users2, Contact } from 'lucide-react'
import { useNavigate } from '@tanstack/react-router'
import { useManagers } from '@/hooks/queries/use-managers'
import { useProjects } from '@/hooks/queries/use-projects'
import { useUsers } from '@/hooks/queries/use-users'
import { useLeads } from '@/hooks/queries/use-leads'
import { StatCard } from '@/components/dashboard/stat-card'
import { StatusDonut } from '@/components/dashboard/status-donut'
import { RecentLeadsTable } from '@/components/dashboard/recent-leads-table'
import { LeadAllocationCard } from '@/components/dashboard/lead-allocation-card'
import { LeadTrendChart } from '@/components/dashboard/lead-trend-chart'
import { LeadSourceChart } from '@/components/dashboard/lead-source-chart'
import { ConversionGauge } from '@/components/dashboard/conversion-gauge'
import { Card, CardBody, CardHeader } from '@/components/ui/card'
import { ButtonLink } from '@/components/ui/button-link'
import { PageLoader } from '@/components/ui/spinner'
import { conversionRate, dailyCounts, periodChange, statusBreakdown } from '@/lib/lead-analytics'

export function AdminDashboard() {
  const { data: managers, isLoading: loadingManagers } = useManagers()
  const { data: projects, isLoading: loadingProjects } = useProjects()
  const { data: users, isLoading: loadingUsers } = useUsers()
  const { data: leads = [], isLoading: loadingLeads } = useLeads()
  const navigate = useNavigate()

  const stats = useMemo(
    () => ({
      status: statusBreakdown(leads),
      rate: conversionRate(leads),
      week: periodChange(leads, 7),
      spark: dailyCounts(leads, 14),
    }),
    [leads],
  )

  if (loadingManagers || loadingProjects || loadingUsers || loadingLeads) {
    return <PageLoader label="Loading organization overview…" />
  }

  const converted = stats.status.CONVERTED ?? 0
  const open = (stats.status.NEW ?? 0) + (stats.status.ASSIGNED ?? 0) + (stats.status.IN_PROGRESS ?? 0)

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total leads"
          value={leads.length}
          icon={Contact}
          tone="brand"
          delay={0}
          change={stats.week.pct}
          trend={`${stats.week.current} this week`}
          sparkline={stats.spark}
          link={{ to: '/leads' }}
        />
        <StatCard label="Managers" value={managers?.length ?? 0} icon={UserCog} tone="sky" delay={0.05} trend="Leading your teams" link={{ to: '/managers' }} />
        <StatCard label="Projects" value={projects?.length ?? 0} icon={FolderKanban} tone="violet" delay={0.1} trend="Active in the portfolio" link={{ to: '/projects' }} />
        <StatCard label="Org users" value={users?.length ?? 0} icon={Users2} tone="emerald" delay={0.15} trend="Across every role" link={{ to: '/users' }} />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Lead flow" subtitle="Leads coming in against conversions, day by day" />
          <CardBody>
            <LeadTrendChart leads={leads} />
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Conversion" subtitle="Share of all leads that closed" />
          <CardBody>
            <ConversionGauge
              rate={stats.rate}
              stats={[
                { label: 'Won', value: converted },
                { label: 'Open', value: open },
                { label: 'Lost', value: stats.status.LOST ?? 0 },
              ]}
            />
          </CardBody>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
        <Card className="xl:col-span-3">
          <CardHeader title="Lead pipeline" subtitle="Status breakdown — click a stage to open it" />
          <CardBody>
            <StatusDonut data={stats.status} onStatusClick={(status) => navigate({ to: '/leads', search: { status } })} />
          </CardBody>
        </Card>
        <Card className="xl:col-span-2">
          <CardHeader title="Top sources" subtitle="Where your leads come from" />
          <CardBody>
            <LeadSourceChart leads={leads} />
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader
          title="Recent leads"
          subtitle="Latest activity across your organization"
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

      <LeadAllocationCard />
    </div>
  )
}
