import { type ReactNode, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowRightLeft,
  CalendarDays,
  CircleAlert,
  FolderKanban,
  History,
  IdCard,
  Mail,
  Pencil,
  Phone,
  Power,
  RotateCcw,
  Send,
  Target,
  UserPlus,
  Workflow,
  X,
} from 'lucide-react'
import { Avatar } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { Spinner } from '@/components/ui/spinner'
import { usePerson, useReactivatePerson, useResendInvite } from '@/hooks/queries/use-people'
import { extractErrorMessage } from '@/lib/api-client'
import { cn, formatDate, formatDateTime } from '@/lib/utils'
import type { PersonDetail } from '@/types/access'
import { historyLabel } from './history-labels'
import { useChartView } from './org-chart-context'
import { DesignationChip, PersonMetaChips } from './person-chips'
import { type PersonAction, PersonActionModal } from './person-action-modals'
import { addableUnder } from './tree-model'

/** Slide-in panel with everything about one person and what the viewer may do to them. */
export function PersonDrawer({ personId, onClose }: { personId: string | null; onClose: () => void }) {
  const open = !!personId
  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-40">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-[#001d1e]/40 backdrop-blur-[2px]"
            onClick={onClose}
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'tween', duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="safe-top safe-bottom absolute right-0 top-0 flex h-full w-full flex-col bg-surface shadow-2xl sm:max-w-md"
            role="dialog"
            aria-modal="true"
          >
            <DrawerBody key={personId} personId={personId} onClose={onClose} />
          </motion.aside>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  )
}

function DrawerBody({ personId, onClose }: { personId: string; onClose: () => void }) {
  const ctx = useChartView()
  const { data: person, isLoading, isError, error } = usePerson(personId)
  const chartPerson = ctx.model.all.get(personId)
  const [action, setAction] = useState<PersonAction | null>(null)
  const [confirmReactivate, setConfirmReactivate] = useState(false)
  const reactivate = useReactivatePerson(personId)
  const resend = useResendInvite(personId)

  // Escape closes the drawer unless one of its own dialogs is on top.
  const busyRef = useRef(false)
  useEffect(() => {
    busyRef.current = !!action || confirmReactivate
  })
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busyRef.current) onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  const header = person ?? chartPerson

  return (
    <>
      <div className="relative flex items-start gap-3 border-b border-slate-100 px-5 py-4 before:absolute before:inset-x-0 before:top-0 before:h-1 before:bg-gradient-to-r before:from-tdm-400 before:to-tdm-600">
        {header ? (
          <>
            <Avatar firstName={header.firstName} lastName={header.lastName} size="lg" />
            <div className="min-w-0 flex-1">
              <h2 className="truncate text-base font-bold tracking-tight text-slate-900">{header.fullName}</h2>
              <div className="mt-1 flex flex-wrap items-center gap-1">
                <DesignationChip designation={header.designation} />
                {header.id === ctx.viewer.userId && (
                  <span className="rounded bg-brand-50 px-1.5 text-[10px] font-semibold text-brand-700">You</span>
                )}
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1" />
        )}
        <button
          onClick={onClose}
          aria-label="Close"
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
        >
          <X className="size-5" />
        </button>
      </div>

      <div className="scrollbar-thin flex-1 overscroll-contain overflow-y-auto px-5 py-4">
        {isLoading && !person ? (
          <div className="flex justify-center py-16">
            <Spinner className="size-7" />
          </div>
        ) : isError || !person ? (
          <div className="flex flex-col items-center gap-2 py-16 text-center">
            <CircleAlert className="size-8 text-rose-500" />
            <p className="text-sm font-semibold text-slate-700">Could not load this person</p>
            <p className="max-w-xs text-xs text-slate-400">{extractErrorMessage(error)}</p>
          </div>
        ) : (
          <PersonDetailView
            person={person}
            onAction={setAction}
            onReactivate={() => setConfirmReactivate(true)}
            onResend={() => resend.mutate()}
            resending={resend.isPending}
          />
        )}
      </div>

      {person && <PersonActionModal action={action} person={person} onClose={() => setAction(null)} />}
      {person && (
        <ConfirmDialog
          open={confirmReactivate}
          onClose={() => setConfirmReactivate(false)}
          title={`Reactivate ${person.fullName}?`}
          description="They can sign in again and get new leads. Leads handed to others when they left stay where they are."
          confirmLabel="Reactivate"
          loading={reactivate.isPending}
          onConfirm={() => reactivate.mutate(undefined, { onSuccess: () => setConfirmReactivate(false) })}
        />
      )}
    </>
  )
}

function PersonDetailView({
  person,
  onAction,
  onReactivate,
  onResend,
  resending,
}: {
  person: PersonDetail
  onAction: (action: PersonAction) => void
  onReactivate: () => void
  onResend: () => void
  resending: boolean
}) {
  const ctx = useChartView()
  const chartPerson = ctx.model.all.get(person.id)
  const canAdd = !!chartPerson && addableUnder(ctx.model, ctx.viewer, chartPerson).length > 0
  const isRoot = !person.managerId && (person.designation?.level ?? 99) <= 1

  const actions: { key: string; label: string; icon: ReactNode; onClick: () => void; danger?: boolean; loading?: boolean }[] = []
  if (canAdd) actions.push({ key: 'add', label: 'Add under them', icon: <UserPlus className="size-4" />, onClick: () => ctx.addPerson({ managerId: person.id }) })
  if (person.canEdit) actions.push({ key: 'edit', label: 'Edit details', icon: <Pencil className="size-4" />, onClick: () => onAction('edit') })
  if (person.canChangeDesignation && person.isActive)
    actions.push({ key: 'designation', label: 'Change designation', icon: <Workflow className="size-4" />, onClick: () => onAction('designation') })
  if (person.canMove && person.isActive && !isRoot)
    actions.push({ key: 'move', label: 'Move team', icon: <ArrowRightLeft className="size-4" />, onClick: () => onAction('move') })
  if (person.canEdit && person.isActive && !person.isVerified)
    actions.push({ key: 'resend', label: 'Resend invite', icon: <Send className="size-4" />, onClick: onResend, loading: resending })
  if (person.canMove && !person.isActive)
    actions.push({ key: 'reactivate', label: 'Reactivate', icon: <RotateCcw className="size-4" />, onClick: onReactivate })
  if (person.canMove && person.isActive)
    actions.push({ key: 'deactivate', label: 'Deactivate', icon: <Power className="size-4" />, onClick: () => onAction('deactivate'), danger: true })

  const chain = [...person.seniors].reverse()
  const personName = (id: string) => ctx.model.all.get(id)?.fullName ?? null
  const designationName = (code: string) => ctx.model.designations.find((d) => d.code === code)?.name ?? code
  const history = [...person.history].sort((a, b) => b.createdAt.localeCompare(a.createdAt))

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-1">
        <PersonMetaChips person={person} openLeads={person.openLeads} teamSize={ctx.model.teamSize.get(person.id)} />
      </div>

      {actions.length > 0 && (
        <div className="grid grid-cols-2 gap-2">
          {actions.map((a) => (
            <Button
              key={a.key}
              type="button"
              size="sm"
              variant={a.danger ? 'outline' : 'secondary'}
              loading={a.loading}
              onClick={a.onClick}
              className={cn('justify-start', a.danger && 'text-rose-600 ring-rose-200 hover:bg-rose-50')}
            >
              {!a.loading && a.icon}
              {a.label}
            </Button>
          ))}
        </div>
      )}

      <Section title="Details">
        <dl className="grid grid-cols-1 gap-2.5 text-sm">
          <Fact icon={<Mail className="size-4" />} label="Email" value={person.email} />
          <Fact icon={<Phone className="size-4" />} label="Mobile" value={person.phone ?? '—'} />
          <Fact icon={<IdCard className="size-4" />} label="Employee code" value={person.employeeCode ?? '—'} />
          <Fact icon={<CalendarDays className="size-4" />} label="Joined" value={formatDate(person.dateOfJoining)} />
          <Fact icon={<Target className="size-4" />} label="Open leads" value={String(person.openLeads)} />
        </dl>
        <p className="mt-3 text-xs text-slate-400">
          {person.addedBy ? (
            <>
              Added by <span className="font-medium text-slate-600">{person.addedBy.name}</span>
              {person.addedBy.designationName && <> ({person.addedBy.designationName})</>} on {formatDate(person.createdAt)}
            </>
          ) : (
            <>In the CRM since {formatDate(person.createdAt)}</>
          )}
        </p>
      </Section>

      <Section title="Reports to">
        {chain.length === 0 ? (
          <p className="text-sm text-slate-400">No one — they are at the top.</p>
        ) : (
          <ol className="flex flex-col">
            {chain.map((s) => (
              <li key={s.id} className="relative flex gap-3 pb-3 last:pb-0">
                <span aria-hidden className="absolute left-[5px] top-4 h-full w-0.5 bg-slate-200" />
                <span className="relative mt-1.5 size-3 shrink-0 rounded-full bg-slate-300 ring-2 ring-surface" />
                <PersonLink id={s.id} name={s.name} sub={s.designationName} inactive={!s.isActive} />
              </li>
            ))}
            <li className="relative flex gap-3">
              <span className="relative mt-1.5 size-3 shrink-0 rounded-full bg-brand-500 ring-2 ring-surface" />
              <span className="text-sm font-semibold text-slate-800">{person.fullName}</span>
            </li>
          </ol>
        )}
      </Section>

      <Section title={`Direct reports (${person.directReports.length})`}>
        {person.directReports.length === 0 ? (
          <p className="text-sm text-slate-400">No one reports to them.</p>
        ) : (
          <ul className="flex flex-col gap-1">
            {person.directReports.map((r) => (
              <li key={r.id}>
                <PersonLink id={r.id} name={r.name} sub={r.designationName} inactive={!r.isActive} />
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Projects">
        {person.projects.length === 0 ? (
          <p className="text-sm text-slate-400">No projects.</p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {person.projects.map((p) => (
              <span
                key={p.id}
                className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600"
              >
                <FolderKanban className="size-3" />
                {p.name}
              </span>
            ))}
          </div>
        )}
      </Section>

      <Section title="History" icon={<History className="size-4" />}>
        {history.length === 0 ? (
          <p className="text-sm text-slate-400">Nothing recorded yet.</p>
        ) : (
          <ol className="flex flex-col gap-3">
            {history.map((h) => {
              const label = historyLabel(h, { personName, designationName })
              return (
                <li key={h.id} className="rounded-xl bg-slate-50 px-3 py-2.5">
                  <p className="text-sm font-medium text-slate-800">{label.title}</p>
                  {label.detail && <p className="mt-0.5 text-xs text-slate-500">{label.detail}</p>}
                  {h.reason && <p className="mt-1 text-xs italic text-slate-500">“{h.reason}”</p>}
                  <p className="mt-1 text-[11px] text-slate-400">
                    {h.performedBy.name} · {formatDateTime(h.createdAt)}
                  </p>
                </li>
              )
            })}
          </ol>
        )}
      </Section>
    </div>
  )
}

function Section({ title, icon, children }: { title: string; icon?: ReactNode; children: ReactNode }) {
  return (
    <section>
      <h3 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-400">
        {icon}
        {title}
      </h3>
      {children}
    </section>
  )
}

function Fact({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="text-slate-400">{icon}</span>
      <dt className="w-28 shrink-0 text-slate-500">{label}</dt>
      <dd className="min-w-0 truncate font-medium text-slate-800">{value}</dd>
    </div>
  )
}

/** A senior or report; opens their details when they are in the viewer's chart. */
function PersonLink({ id, name, sub, inactive }: { id: string; name: string; sub: string | null; inactive?: boolean }) {
  const ctx = useChartView()
  const visible = ctx.model.all.has(id)
  const content = (
    <span className={cn('min-w-0', inactive && 'opacity-60')}>
      <span className="block truncate text-sm font-medium text-slate-800">
        {name}
        {inactive && <span className="ml-1.5 text-[11px] font-normal text-slate-400">(inactive)</span>}
      </span>
      {sub && <span className="block truncate text-xs text-slate-400">{sub}</span>}
    </span>
  )
  if (!visible) return content
  return (
    <button
      type="button"
      onClick={() => ctx.openPerson(id)}
      className="-mx-1.5 flex min-w-0 rounded-lg px-1.5 py-0.5 text-left hover:bg-slate-50"
    >
      {content}
    </button>
  )
}
