import { useMemo, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { ArrowRight, Check, CheckCircle2, CircleDashed, ClipboardCheck, ExternalLink, Undo2, X, XCircle } from 'lucide-react'
import { PageHeader } from '@/components/ui/page-header'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Tabs } from '@/components/ui/tabs'
import { EmptyState } from '@/components/ui/empty-state'
import { PageLoader } from '@/components/ui/spinner'
import { Textarea } from '@/components/ui/select'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { useAccess } from '@/hooks/use-access'
import {
  useApprovals,
  useApprovalsInboxCount,
  useCancelApproval,
  useDecideApproval,
  useDesignations,
} from '@/hooks/queries/use-people'
import { cn, formatCurrency, formatDateTime, formatLeadNumber } from '@/lib/utils'
import type {
  ApprovalBox,
  ApprovalDecision,
  ApprovalRequest,
  ApprovalStatus,
  ApprovalStep,
  PerformanceSnapshot,
} from '@/types/access'

const TYPE_LABELS: Record<ApprovalRequest['type'], string> = {
  DESIGNATION_CHANGE: 'Designation change',
  LEAD_TAKEOVER: 'Lead takeover',
}

const STATUS_VARIANT: Record<ApprovalStatus, 'warning' | 'success' | 'danger' | 'neutral'> = {
  PENDING: 'warning',
  APPROVED: 'success',
  REJECTED: 'danger',
  CANCELLED: 'neutral',
}

const STATUS_LABELS: Record<ApprovalStatus, string> = {
  PENDING: 'Pending',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
  CANCELLED: 'Withdrawn',
}

export function ApprovalsPage() {
  const { orgWide } = useAccess()
  const [box, setBox] = useState<ApprovalBox>('inbox')
  const { data: inboxCount } = useApprovalsInboxCount()
  const { data: requests, isLoading } = useApprovals(box)
  const { data: designations } = useDesignations()

  const designationName = useMemo(() => {
    const byCode = new Map((designations ?? []).map((d) => [d.code, d.name]))
    return (code: string) => byCode.get(code) ?? code
  }, [designations])

  const tabs = [
    { value: 'inbox', label: 'Waiting for me', count: inboxCount },
    { value: 'mine', label: 'My requests' },
    ...(orgWide ? [{ value: 'all', label: 'All' }] : []),
  ]

  return (
    <div>
      <PageHeader
        title="Approvals"
        description="Designation changes and lead takeovers that need a senior's decision."
      />
      <div className="mb-5">
        <Tabs tabs={tabs} active={box} onChange={(v) => setBox(v as ApprovalBox)} />
      </div>

      {isLoading ? (
        <PageLoader />
      ) : !requests?.length ? (
        <EmptyState
          icon={ClipboardCheck}
          title={box === 'inbox' ? 'Nothing waiting for you' : box === 'mine' ? 'You have not raised any requests' : 'No requests yet'}
          description={
            box === 'inbox'
              ? 'Requests that need your decision show up here.'
              : 'Designation changes and lead takeovers you ask for show up here.'
          }
        />
      ) : (
        <div className="flex flex-col gap-4">
          {requests.map((r) => (
            <ApprovalCard key={r.id} request={r} designationName={designationName} />
          ))}
        </div>
      )}
    </div>
  )
}

function ApprovalCard({
  request: r,
  designationName,
}: {
  request: ApprovalRequest
  designationName: (code: string) => string
}) {
  const decide = useDecideApproval()
  const cancel = useCancelApproval()
  const [comment, setComment] = useState('')
  const [pending, setPending] = useState<ApprovalDecision | null>(null)
  const [confirmWithdraw, setConfirmWithdraw] = useState(false)

  const submit = (decision: ApprovalDecision) => {
    setPending(decision)
    decide.mutate(
      { id: r.id, decision, comment: comment.trim() || undefined },
      { onSuccess: () => setComment(''), onSettled: () => setPending(null) },
    )
  }

  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="brand">{TYPE_LABELS[r.type]}</Badge>
            <Badge variant={STATUS_VARIANT[r.status]}>{STATUS_LABELS[r.status]}</Badge>
            <span className="text-xs text-slate-400">{formatDateTime(r.createdAt)}</span>
          </div>
          <p className="mt-2 text-[15px] font-semibold text-slate-900">{r.summary}</p>
          <p className="mt-1 text-sm text-slate-500">
            Requested by <PersonName person={r.requestedBy} />
            {r.subject && (
              <>
                {' '}
                for <PersonName person={r.subject} />
              </>
            )}
            {r.toDesignation && (
              <>
                {' '}
                <ArrowRight className="inline size-3.5 align-[-2px] text-slate-400" />{' '}
                <span className="font-medium text-slate-700">{r.toDesignation.name}</span>
              </>
            )}
          </p>
          {r.reason && (
            <p className="mt-2 rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-600">
              <span className="font-medium text-slate-700">Reason: </span>
              {r.reason}
            </p>
          )}
        </div>

        {r.lead && (
          <Link
            to="/leads/$leadId"
            params={{ leadId: r.lead.id }}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-brand-700 hover:bg-brand-50"
          >
            Lead {formatLeadNumber(r.lead.leadNumber)} · {r.lead.fullName}
            <ExternalLink className="size-3.5" />
          </Link>
        )}
      </div>

      {r.type === 'DESIGNATION_CHANGE' && r.reportSnapshot && <SnapshotGrid snapshot={r.reportSnapshot} />}

      <StepsTimeline steps={r.steps} currentStep={r.currentStep} status={r.status} designationName={designationName} />

      {(r.canDecide || r.canCancel) && (
        <div className="mt-4 border-t border-slate-100 pt-4">
          {r.canDecide && (
            <div className="flex flex-col gap-3">
              <Textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Comment (optional)"
                className="min-h-16"
                maxLength={1000}
              />
              <div className="flex flex-wrap justify-end gap-2">
                <Button
                  variant="outline"
                  onClick={() => submit('REJECTED')}
                  loading={pending === 'REJECTED'}
                  disabled={decide.isPending}
                >
                  <X className="size-4" /> Reject
                </Button>
                <Button onClick={() => submit('APPROVED')} loading={pending === 'APPROVED'} disabled={decide.isPending}>
                  <Check className="size-4" /> Approve
                </Button>
              </div>
            </div>
          )}
          {r.canCancel && !r.canDecide && (
            <div className="flex justify-end">
              <Button variant="ghost" onClick={() => setConfirmWithdraw(true)}>
                <Undo2 className="size-4" /> Withdraw request
              </Button>
            </div>
          )}
        </div>
      )}

      <ConfirmDialog
        open={confirmWithdraw}
        onClose={() => setConfirmWithdraw(false)}
        onConfirm={() => cancel.mutate(r.id, { onSuccess: () => setConfirmWithdraw(false) })}
        loading={cancel.isPending}
        title="Withdraw this request?"
        description="The approvers will no longer see it. You can raise it again later."
        confirmLabel="Withdraw"
        variant="danger"
      />
    </Card>
  )
}

function PersonName({ person }: { person: { name: string; designationName: string | null } }) {
  return (
    <span>
      <span className="font-medium text-slate-700">{person.name}</span>
      {person.designationName && <span className="text-slate-400"> ({person.designationName})</span>}
    </span>
  )
}

function StepsTimeline({
  steps,
  currentStep,
  status,
  designationName,
}: {
  steps: ApprovalStep[]
  currentStep: number
  status: ApprovalStatus
  designationName: (code: string) => string
}) {
  if (!steps.length) return null
  return (
    <ol className="mt-4 flex flex-col gap-3">
      {steps.map((s) => {
        const waiting = !s.decision && status === 'PENDING' && s.stepNo === currentStep
        const Icon = s.decision === 'APPROVED' ? CheckCircle2 : s.decision === 'REJECTED' ? XCircle : CircleDashed
        const approverLabel =
          s.approver?.name ??
          (s.approverDesignations.length ? s.approverDesignations.map(designationName).join(' / ') : 'Approver')
        return (
          <li key={s.stepNo} className="flex gap-3">
            <Icon
              className={cn(
                'mt-0.5 size-5 shrink-0',
                s.decision === 'APPROVED' && 'text-emerald-600',
                s.decision === 'REJECTED' && 'text-rose-600',
                !s.decision && (waiting ? 'text-amber-500' : 'text-slate-300'),
              )}
            />
            <div className="min-w-0 text-sm">
              <p className="text-slate-700">
                <span className="font-medium">{approverLabel}</span>
                {s.approver?.designationName && <span className="text-slate-400"> ({s.approver.designationName})</span>}
                <span className="text-slate-500">
                  {' — '}
                  {s.decision === 'APPROVED'
                    ? 'approved'
                    : s.decision === 'REJECTED'
                      ? 'rejected'
                      : waiting
                        ? 'waiting for a decision'
                        : status === 'PENDING'
                          ? 'next'
                          : 'not needed'}
                </span>
                {s.decidedAt && <span className="text-xs text-slate-400"> · {formatDateTime(s.decidedAt)}</span>}
              </p>
              {s.routedBecauseMissing && (
                <p className="mt-0.5 text-xs text-amber-700">
                  Sent here because there is no {designationName(s.routedBecauseMissing)} above them.
                </p>
              )}
              {s.comment && <p className="mt-1 rounded-lg bg-slate-50 px-2.5 py-1.5 text-slate-600">“{s.comment}”</p>}
            </div>
          </li>
        )
      })}
    </ol>
  )
}

function SnapshotGrid({ snapshot }: { snapshot: PerformanceSnapshot }) {
  const p = snapshot.last90Days
  const a = snapshot.attendanceLast30Days
  const stats: { label: string; value: string | number }[] = [
    { label: 'Leads (90 days)', value: p.leadsAssigned },
    { label: 'Conversions', value: p.conversions },
    { label: 'Conversion rate', value: p.conversionRate === null ? '—' : `${p.conversionRate}%` },
    { label: 'Booking value', value: formatCurrency(p.bookingValue) },
    { label: 'Lost', value: p.lost },
    { label: 'Open leads now', value: snapshot.openLeadsNow },
    { label: 'Present (30 days)', value: a.present + a.onSiteVisit },
    { label: 'Half / leave / absent', value: `${a.halfDay} / ${a.onLeave} / ${a.absent}` },
  ]
  return (
    <div className="mt-4">
      <p className="mb-2 text-xs font-semibold tracking-wide text-slate-400 uppercase">
        Performance when requested · {formatDateTime(snapshot.generatedAt)}
      </p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-xl bg-slate-50 px-3 py-2">
            <p className="text-[11px] text-slate-500">{s.label}</p>
            <p className="text-sm font-semibold text-slate-900">{s.value}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
