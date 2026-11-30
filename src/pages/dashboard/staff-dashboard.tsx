import { useMemo } from 'react'
import { CheckCircle2, Contact, TrendingUp } from 'lucide-react'
import { useNavigate } from '@tanstack/react-router'
import { useAuthStore } from '@/store/auth-store'
import { useEmployeeSummary } from '@/hooks/queries/use-employees'
import { useLeads } from '@/hooks/queries/use-leads'
import { StatCard } from '@/components/dashboard/stat-card'
import { StatusDonut } from '@/components/dashboard/status-donut'
import { RecentLeadsTable } from '@/components/dashboard/recent-leads-table'
import { CheckInCard } from '@/components/attendance/check-in-card'
import { Card, CardBody, CardHeader } from '@/components/ui/card'
import { ButtonLink } from '@/components/ui/button-link'
import { PageLoader } from '@/components/ui/spinner'
import { LeadTrendChart } from '@/components/dashboard/lead-trend-chart'
import { ConversionGauge } from '@/components/dashboard/conversion-gauge'
import { conversionRate, dailyCounts, periodChange, statusBreakdown } from '@/lib/lead-analytics'

export function StaffDashboard() {
  const user = useAuthStore((s) => s.user)
  const { data: summary, isLoading: loadingSummary } = useEmployeeSummary(user?.id)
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

  if (loadingSummary || loadingLeads) return <PageLoader label="Loading your workspace…" />

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Active workload"
          value={summary?.activeWorkload ?? 0}
          icon={TrendingUp}
          tone="brand"
          delay={0}
          trend="Leads you're working"
          link={{ to: '/leads' }}
        />
        <StatCard
          label="Conversions"
          value={summary?.totalConversions ?? 0}
          icon={CheckCircle2}
          tone="emerald"
          delay={0.05}
          trend={`${stats.rate}% conversion rate`}
          link={{ to: '/leads', search: { status: 'CONVERTED' } }}
        />
        <StatCard
          label="My leads"
          value={leads.length}
          icon={Contact}
          tone="sky"
          delay={0.1}
          change={stats.week.pct}
          trend={`${stats.week.current} this week`}
          sparkline={stats.spark}
          link={{ to: '/leads' }}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
        <div className="xl:col-span-2">
          <CheckInCard showAttendanceLink />
        </div>

        <Card className="xl:col-span-3">
          <CardHeader title="My pipeline" subtitle="Status breakdown of your leads" />
          <CardBody>
            <StatusDonut
              data={summary?.statusBreakdown ?? {}}
              onStatusClick={(status) => navigate({ to: '/leads', search: { status } })}
            />
          </CardBody>
        </Card>

        <Card className="xl:col-span-3">
          <CardHeader title="My lead flow" subtitle="New leads against conversions" />
          <CardBody>
            <LeadTrendChart leads={leads} />
          </CardBody>
        </Card>

        <Card className="xl:col-span-2">
          <CardHeader title="My conversion" subtitle="Share of your leads that closed" />
          <CardBody>
            <ConversionGauge
              rate={stats.rate}
              stats={[
                { label: 'Won', value: stats.status.CONVERTED ?? 0 },
                { label: 'Active', value: summary?.activeWorkload ?? 0 },
                { label: 'Lost', value: stats.status.LOST ?? 0 },
              ]}
            />
          </CardBody>
        </Card>

        <Card className="xl:col-span-5">
          <CardHeader
            title="My recent leads"
            subtitle="Leads currently assigned to you"
            action={
              <ButtonLink to="/leads" variant="secondary" size="sm">
                View all
              </ButtonLink>
            }
          />
          <CardBody className="p-0 pt-4">
            <RecentLeadsTable leads={leads.slice(0, 6)} />
          </CardBody>
        </Card>
      </div>
    </div>
  )
}
