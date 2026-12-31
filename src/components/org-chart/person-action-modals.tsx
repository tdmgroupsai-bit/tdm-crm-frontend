import { type ReactNode, useMemo, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { CircleAlert, Info } from 'lucide-react'
import { Modal } from '@/components/ui/modal'
import { Field, Input } from '@/components/ui/input'
import { Select, Textarea } from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import { MultiSelect } from '@/components/ui/multi-select'
import {
  useDeactivatePerson,
  useMovePerson,
  useRequestDesignationChange,
  useUpdatePerson,
} from '@/hooks/queries/use-people'
import { useProjects } from '@/hooks/queries/use-projects'
import { cn } from '@/lib/utils'
import type { DeactivateLeadsMode, MoveLeadsMode, PersonDetail, UpdatePersonPayload } from '@/types/access'
import { canManageSegmentsIn, useChartView } from './org-chart-context'
import { PersonPicker } from './person-picker'
import { RegionSelect, SegmentSelect } from './territory-selects'
import { byPersonOrder, canGive, levelOf, subtreeIds } from './tree-model'

export type PersonAction = 'edit' | 'designation' | 'move' | 'deactivate'

/** The modal for one drawer action; only the open one is mounted. */
export function PersonActionModal({
  action,
  person,
  onClose,
}: {
  action: PersonAction | null
  person: PersonDetail
  onClose: () => void
}) {
  const titles: Record<PersonAction, string> = {
    edit: 'Edit details',
    designation: 'Change designation',
    move: 'Move to another team',
    deactivate: 'Deactivate',
  }
  return (
    <Modal
      open={!!action}
      onClose={onClose}
      title={action ? titles[action] : ''}
      subtitle={`${person.fullName} · ${person.designation?.name ?? 'No designation'}`}
      size={action === 'edit' ? 'lg' : 'md'}
    >
      {action === 'edit' && <EditPersonForm person={person} onClose={onClose} />}
      {action === 'designation' && <ChangeDesignationForm person={person} onClose={onClose} />}
      {action === 'move' && <MovePersonForm person={person} onClose={onClose} />}
      {action === 'deactivate' && <DeactivatePersonForm person={person} onClose={onClose} />}
    </Modal>
  )
}

function RadioCard({
  checked,
  onSelect,
  title,
  description,
  disabled,
}: {
  checked: boolean
  onSelect: () => void
  title: string
  description?: string
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={checked}
      disabled={disabled}
      onClick={onSelect}
      className={cn(
        'flex w-full items-start gap-3 rounded-xl px-3.5 py-3 text-left ring-1 ring-inset transition-colors disabled:cursor-not-allowed disabled:opacity-50',
        checked ? 'bg-brand-50 ring-brand-400' : 'bg-surface ring-slate-200 hover:bg-slate-50',
      )}
    >
      <span
        className={cn(
          'mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full ring-1 ring-inset',
          checked ? 'bg-brand-600 ring-brand-600' : 'ring-slate-300',
        )}
      >
        {checked && <span className="size-1.5 rounded-full bg-[#fff]" />}
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-slate-800">{title}</span>
        {description && <span className="mt-0.5 block text-xs text-slate-500">{description}</span>}
      </span>
    </button>
  )
}

function Note({ tone = 'info', children }: { tone?: 'info' | 'warning'; children: ReactNode }) {
  return (
    <p
      className={cn(
        'flex items-start gap-2 rounded-xl px-3 py-2.5 text-xs',
        tone === 'info' ? 'bg-slate-50 text-slate-500' : 'bg-amber-50 text-amber-800',
      )}
    >
      {tone === 'info' ? <Info className="mt-0.5 size-3.5 shrink-0" /> : <CircleAlert className="mt-0.5 size-3.5 shrink-0" />}
      <span>{children}</span>
    </p>
  )
}

function Footer({ onClose, loading, disabled, label, danger }: { onClose: () => void; loading?: boolean; disabled?: boolean; label: string; danger?: boolean }) {
  return (
    <div className="flex justify-end gap-2 pt-1">
      <Button type="button" variant="ghost" onClick={onClose}>
        Cancel
      </Button>
      <Button type="submit" variant={danger ? 'danger' : 'primary'} loading={loading} disabled={disabled}>
        {label}
      </Button>
    </div>
  )
}

/** Active people in the viewer's team (they may be given reports or leads). */
function useTeamHosts() {
  const { model } = useChartView()
  return useMemo(
    () => [...model.all.values()].filter((p) => p.isActive && p.canAddUnder && !!p.designation).sort(byPersonOrder),
    [model],
  )
}

// --- Edit details -----------------------------------------------------------------

const editSchema = z.object({
  firstName: z.string().trim().min(1, 'Required').max(80),
  lastName: z.string().trim().min(1, 'Required').max(80),
  phone: z
    .string()
    .trim()
    .refine((v) => v === '' || /^\+?[0-9]{7,15}$/.test(v), 'Enter a valid mobile number'),
  employeeCode: z.string().trim().max(40, 'Max 40 characters'),
  dateOfJoining: z.string(),
})
type EditValues = z.infer<typeof editSchema>

function EditPersonForm({ person, onClose }: { person: PersonDetail; onClose: () => void }) {
  const ctx = useChartView()
  const update = useUpdatePerson(person.id)
  const { data: projects = [] } = useProjects()
  const territory = person.designation?.territory ?? 'NONE'
  const manager = person.managerId ? ctx.model.all.get(person.managerId) : undefined
  const initialProjects = useMemo(() => person.projects.map((p) => p.id), [person.projects])
  const [regionId, setRegionId] = useState(person.region?.id ?? '')
  const [segmentId, setSegmentId] = useState(person.segment?.id ?? '')
  const [projectIds, setProjectIds] = useState<string[]>(initialProjects)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<EditValues>({
    resolver: zodResolver(editSchema),
    defaultValues: {
      firstName: person.firstName,
      lastName: person.lastName,
      phone: person.phone ?? '',
      employeeCode: person.employeeCode ?? '',
      dateOfJoining: person.dateOfJoining?.slice(0, 10) ?? '',
    },
  })

  const onSubmit = (v: EditValues) => {
    const payload: UpdatePersonPayload = {}
    if (v.firstName !== person.firstName) payload.firstName = v.firstName
    if (v.lastName !== person.lastName) payload.lastName = v.lastName
    if (v.phone && v.phone !== (person.phone ?? '')) payload.phone = v.phone
    if (v.employeeCode !== (person.employeeCode ?? '')) payload.employeeCode = v.employeeCode || null
    if (v.dateOfJoining !== (person.dateOfJoining?.slice(0, 10) ?? '')) payload.dateOfJoining = v.dateOfJoining || null
    if (territory === 'REGION' && regionId !== (person.region?.id ?? '')) payload.regionId = regionId || null
    if (territory === 'SEGMENT' && segmentId !== (person.segment?.id ?? '')) payload.segmentId = segmentId || null
    const sameProjects =
      projectIds.length === initialProjects.length && projectIds.every((id) => initialProjects.includes(id))
    if (!sameProjects) payload.projectIds = projectIds
    if (Object.keys(payload).length === 0) return onClose()
    update.mutate(payload, { onSuccess: onClose })
  }

  // Projects they have that the viewer's list doesn't include still show by name.
  const projectName = (id: string) =>
    projects.find((p) => p.id === id)?.name ?? person.projects.find((p) => p.id === id)?.name ?? id
  const projectOptions = [...new Set([...projects.map((p) => p.id), ...initialProjects])]

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="First name" error={errors.firstName?.message} required>
          <Input {...register('firstName')} error={!!errors.firstName} />
        </Field>
        <Field label="Last name" error={errors.lastName?.message} required>
          <Input {...register('lastName')} error={!!errors.lastName} />
        </Field>
        <Field label="Mobile number" error={errors.phone?.message}>
          <Input type="tel" {...register('phone')} error={!!errors.phone} placeholder="+919876543210" />
        </Field>
        <Field label="Employee code" error={errors.employeeCode?.message}>
          <Input {...register('employeeCode')} error={!!errors.employeeCode} />
        </Field>
        <Field label="Date of joining">
          <Input type="date" {...register('dateOfJoining')} />
        </Field>
        <Field label="Email" hint="The sign-in email can't be changed here">
          <Input value={person.email} disabled readOnly />
        </Field>
      </div>

      {territory === 'REGION' && (
        <Field label="Region" hint="Everyone under them takes this region.">
          <RegionSelect regions={ctx.regions} value={regionId} onChange={setRegionId} canCreate={ctx.can('regions.manage')} />
        </Field>
      )}
      {territory === 'SEGMENT' && (
        <Field
          label="Segment"
          hint={manager?.region ? `Segments of ${manager.region.name}. Everyone under them takes this segment.` : undefined}
        >
          <SegmentSelect
            regions={ctx.regions}
            regionId={manager?.region?.id ?? null}
            value={segmentId}
            onChange={setSegmentId}
            canCreateIn={(id) => canManageSegmentsIn(ctx, id)}
          />
        </Field>
      )}

      {projectOptions.length > 0 && (
        <Field label="Projects">
          <MultiSelect
            options={projectOptions}
            value={projectIds}
            onChange={setProjectIds}
            formatLabel={projectName}
            placeholder="No projects"
            searchable
            searchPlaceholder="Search projects…"
          />
        </Field>
      )}

      <Footer onClose={onClose} loading={update.isPending} label="Save" />
    </form>
  )
}

// --- Change designation -----------------------------------------------------------

function ChangeDesignationForm({ person, onClose }: { person: PersonDetail; onClose: () => void }) {
  const { model, viewer } = useChartView()
  const change = useRequestDesignationChange(person.id)
  const hosts = useTeamHosts()
  const options = model.designations.filter((d) => d.id !== person.designation?.id && canGive(viewer, d))
  const currentLevel = levelOf(person)
  // Default to the next step up (a promotion), else the next one down.
  const suggested =
    options.filter((d) => d.level < currentLevel).slice(-1)[0] ?? options.find((d) => d.level > currentLevel) ?? options[0]
  const [toId, setToId] = useState(suggested?.id ?? '')
  const [newManagerId, setNewManagerId] = useState('')
  const [reason, setReason] = useState('')

  const to = options.find((d) => d.id === toId)
  const subtree = useMemo(() => subtreeIds(model.all.values(), person.id), [model, person.id])
  const manager = person.managerId ? model.all.get(person.managerId) : undefined
  const reports = [...model.all.values()].filter((p) => p.managerId === person.id)
  const managerOptions = to ? hosts.filter((p) => levelOf(p) < to.level && !subtree.has(p.id)) : []
  const managerTooJunior = !!to && to.code !== 'MD' && !!manager && levelOf(manager) >= to.level
  const blockingReports = to ? reports.filter((r) => levelOf(r) <= to.level) : []
  const needsNewManager = managerTooJunior && !newManagerId

  const chooseDesignation = (id: string) => {
    setToId(id)
    const next = options.find((d) => d.id === id)
    if (newManagerId && next && levelOf(model.all.get(newManagerId)) >= next.level) setNewManagerId('')
  }

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!to || needsNewManager || blockingReports.length) return
    change.mutate(
      { toDesignationId: to.id, newManagerId: newManagerId || undefined, reason: reason.trim() || undefined },
      { onSuccess: onClose },
    )
  }

  if (!options.length) {
    return <p className="text-sm text-slate-500">There is no other designation you can give.</p>
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <Field label="New designation" required>
        <Select value={toId} onChange={(e) => chooseDesignation(e.target.value)}>
          {options.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
              {person.designation ? (d.level < person.designation.level ? ' (promotion)' : ' (move down)') : ''}
            </option>
          ))}
        </Select>
      </Field>

      {to && to.code !== 'MD' && (
        <Field
          label="New manager"
          hint={
            managerTooJunior
              ? undefined
              : `Optional — they keep reporting to ${manager?.fullName ?? 'their current manager'} otherwise`
          }
          error={
            managerTooJunior && !newManagerId
              ? `${manager?.fullName} is not senior to a ${to.name} — choose who they report to now`
              : undefined
          }
        >
          <PersonPicker
            people={managerOptions}
            value={newManagerId}
            onChange={setNewManagerId}
            clearable
            placeholder={manager ? `Keep ${manager.fullName}` : 'Choose a new manager'}
            emptyText={`No one in your team is senior to a ${to.name}`}
          />
        </Field>
      )}

      {blockingReports.length > 0 && to && (
        <Note tone="warning">
          {blockingReports.map((r) => r.fullName).join(', ')} report{blockingReports.length === 1 ? 's' : ''} to them and
          would not be junior to a {to.name}. Move {blockingReports.length === 1 ? 'them' : 'those people'} to another
          team first.
        </Note>
      )}

      <Field label="Reason" hint="The approvers see this">
        <Textarea value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Why the change?" maxLength={500} />
      </Field>

      <Note>
        {viewer.orgWide
          ? 'This applies straight away.'
          : 'This goes for approval: the Regional Sales Head first, then a Director or the Managing Director. It applies once approved.'}
      </Note>

      <Footer
        onClose={onClose}
        loading={change.isPending}
        disabled={!to || needsNewManager || blockingReports.length > 0}
        label={viewer.orgWide ? 'Change designation' : 'Send for approval'}
      />
    </form>
  )
}

// --- Move to another team -----------------------------------------------------------

function MovePersonForm({ person, onClose }: { person: PersonDetail; onClose: () => void }) {
  const { model } = useChartView()
  const move = useMovePerson(person.id)
  const hosts = useTeamHosts()
  const [newManagerId, setNewManagerId] = useState('')
  const [leadsMode, setLeadsMode] = useState<MoveLeadsMode>('MOVE_WITH_PERSON')
  const [reason, setReason] = useState('')

  const subtree = useMemo(() => subtreeIds(model.all.values(), person.id), [model, person.id])
  const level = levelOf(person)
  const options = hosts.filter((p) => levelOf(p) < level && !subtree.has(p.id) && p.id !== person.managerId)
  const teamCount = subtree.size - 1
  const manager = person.managerId ? model.all.get(person.managerId) : undefined

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newManagerId) return
    move.mutate({ newManagerId, leadsMode, reason: reason.trim() || undefined }, { onSuccess: onClose })
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <Field
        label="New manager"
        required
        hint={manager ? `Currently reports to ${manager.fullName}` : undefined}
      >
        <PersonPicker
          people={options}
          value={newManagerId}
          onChange={setNewManagerId}
          placeholder="Choose who they report to"
          emptyText="No one else in your team is senior to them"
        />
      </Field>

      {teamCount > 0 && (
        <Note>
          Their team of {teamCount} {teamCount === 1 ? 'person moves' : 'people move'} with them.
        </Note>
      )}

      <div className="flex flex-col gap-2" role="radiogroup" aria-label="Their open leads">
        <p className="text-sm font-medium text-slate-700">
          Their open leads <span className="font-normal text-slate-400">({person.openLeads})</span>
        </p>
        <RadioCard
          checked={leadsMode === 'MOVE_WITH_PERSON'}
          onSelect={() => setLeadsMode('MOVE_WITH_PERSON')}
          title="Move with their open leads"
          description="They keep working their leads in the new team."
        />
        <RadioCard
          checked={leadsMode === 'REDISTRIBUTE_IN_OLD_TEAM'}
          onSelect={() => setLeadsMode('REDISTRIBUTE_IN_OLD_TEAM')}
          title="Leave their leads with the old team"
          description={`Shared out round robin across ${manager ? `${manager.fullName}'s` : 'the old'} team.`}
        />
      </div>

      <Field label="Reason">
        <Textarea value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Optional" maxLength={500} />
      </Field>

      <Footer onClose={onClose} loading={move.isPending} disabled={!newManagerId} label="Move" />
    </form>
  )
}

// --- Deactivate -------------------------------------------------------------------------

function DeactivatePersonForm({ person, onClose }: { person: PersonDetail; onClose: () => void }) {
  const { model } = useChartView()
  const deactivate = useDeactivatePerson(person.id)
  const hosts = useTeamHosts()
  const manager = person.managerId ? model.all.get(person.managerId) : undefined
  const [leadsMode, setLeadsMode] = useState<DeactivateLeadsMode>(person.managerId ? 'ROUND_ROBIN_TEAM' : 'ASSIGN_TO')
  const [assignTo, setAssignTo] = useState('')
  const [reason, setReason] = useState('')

  const subtree = useMemo(() => subtreeIds(model.all.values(), person.id), [model, person.id])
  const reports = [...model.all.values()].filter((p) => p.managerId === person.id)
  // Their new manager must be senior to every one of them.
  const seniorMostReport = reports.length ? Math.min(...reports.map((r) => levelOf(r))) : 99
  const reportManagerOptions = hosts.filter((p) => levelOf(p) < seniorMostReport && !subtree.has(p.id))
  const [reportsTo, setReportsTo] = useState(() =>
    manager && reportManagerOptions.some((p) => p.id === manager.id) ? manager.id : '',
  )
  // Anyone active in the viewer's team except them; people who work leads first.
  const leadTakers = hosts
    .filter((p) => p.id !== person.id)
    .sort((a, b) => Number(!!b.designation?.receivesLeads) - Number(!!a.designation?.receivesLeads) || byPersonOrder(a, b))
  const hasLeads = person.openLeads > 0 || !person.managerId
  const mode: DeactivateLeadsMode = hasLeads ? leadsMode : 'ROUND_ROBIN_TEAM'

  const missingAssignee = mode === 'ASSIGN_TO' && !assignTo
  const missingReportsTo = reports.length > 0 && !reportsTo

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (missingAssignee || missingReportsTo) return
    deactivate.mutate(
      {
        leadsMode: mode,
        assignToUserId: mode === 'ASSIGN_TO' ? assignTo : undefined,
        newManagerForReportsId: reports.length ? reportsTo : undefined,
        reason: reason.trim() || undefined,
      },
      { onSuccess: onClose },
    )
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <Note tone="warning">They are signed out straight away and can't sign in until someone reactivates them.</Note>

      {hasLeads ? (
        <div className="flex flex-col gap-2" role="radiogroup" aria-label="Their open leads">
          <p className="text-sm font-medium text-slate-700">
            Their open leads <span className="font-normal text-slate-400">({person.openLeads})</span>
          </p>
          <RadioCard
            checked={mode === 'ROUND_ROBIN_TEAM'}
            onSelect={() => setLeadsMode('ROUND_ROBIN_TEAM')}
            disabled={!person.managerId}
            title="Share round robin across the team"
            description={
              manager
                ? `One by one across ${manager.fullName}'s team.`
                : 'Not available — they have no team above them to share with.'
            }
          />
          <RadioCard
            checked={mode === 'ASSIGN_TO'}
            onSelect={() => setLeadsMode('ASSIGN_TO')}
            title="Give them all to one person"
          />
          {mode === 'ASSIGN_TO' && (
            <PersonPicker
              people={leadTakers}
              value={assignTo}
              onChange={setAssignTo}
              placeholder="Who takes their leads?"
              emptyText="No one in your team can take them"
            />
          )}
        </div>
      ) : (
        <Note>They have no open leads.</Note>
      )}

      {reports.length > 0 && (
        <Field
          label={`Their ${reports.length === 1 ? 'direct report' : `${reports.length} direct reports`} will report to`}
          required
          hint={reports.map((r) => r.fullName).join(', ')}
        >
          <PersonPicker
            people={reportManagerOptions}
            value={reportsTo}
            onChange={setReportsTo}
            placeholder="Choose their new manager"
            emptyText="No one in your team is senior to all of them"
          />
        </Field>
      )}

      <Field label="Reason">
        <Textarea value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Optional" maxLength={500} />
      </Field>

      <Footer
        onClose={onClose}
        loading={deactivate.isPending}
        disabled={missingAssignee || missingReportsTo}
        label="Deactivate"
        danger
      />
    </form>
  )
}

