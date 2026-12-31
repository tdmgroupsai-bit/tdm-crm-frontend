import { useMemo, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'
import { Eye, EyeOff, Info, WandSparkles } from 'lucide-react'
import { Modal } from '@/components/ui/modal'
import { Field, Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import { MultiSelect } from '@/components/ui/multi-select'
import { CopyButton } from '@/components/ui/copy-button'
import { useCreatePerson } from '@/hooks/queries/use-people'
import { useProjects } from '@/hooks/queries/use-projects'
import type { Designation, OrgChartPerson } from '@/types/access'
import { type AddPreset, canManageSegmentsIn, useChartView } from './org-chart-context'
import { PersonPicker } from './person-picker'
import { RegionSelect, SegmentSelect } from './territory-selects'
import { byPersonOrder, canGive, generatePassword, levelOf } from './tree-model'

const schema = z.object({
  firstName: z.string().trim().min(1, 'Required').max(80),
  lastName: z.string().trim().min(1, 'Required').max(80),
  email: z.string().trim().min(1, 'Required').email('Enter a valid email'),
  phone: z
    .string()
    .trim()
    .min(1, 'Required')
    .regex(/^\+?[0-9]{7,15}$/, 'Enter a valid mobile number'),
  employeeCode: z.string().trim().max(40, 'Max 40 characters'),
  password: z.string().min(8, 'Min 8 characters'),
  dateOfJoining: z.string(),
})
type FormValues = z.infer<typeof schema>

export function AddPersonModal({ preset, onClose }: { preset: AddPreset | null; onClose: () => void }) {
  return (
    <Modal
      open={!!preset}
      onClose={onClose}
      title="Add a person"
      subtitle="They get an email to verify their account before they can sign in"
      size="lg"
    >
      {preset && <AddPersonForm preset={preset} onClose={onClose} />}
    </Modal>
  )
}

function AddPersonForm({ preset, onClose }: { preset: AddPreset; onClose: () => void }) {
  const ctx = useChartView()
  const { model, viewer, regions } = ctx
  const create = useCreatePerson()
  const { data: projects = [] } = useProjects()

  /** Everyone the viewer may add people under. */
  const hosts = useMemo(
    () => [...model.all.values()].filter((p) => p.isActive && p.canAddUnder && !!p.designation).sort(byPersonOrder),
    [model],
  )
  const presetManager = preset.managerId ? model.all.get(preset.managerId) : undefined
  const givable = model.designations.filter(
    (d) => canGive(viewer, d) && (!presetManager || d.level > levelOf(presetManager)),
  )

  const managersFor = (designation: Designation | undefined): OrgChartPerson[] =>
    designation && designation.code !== 'MD' ? hosts.filter((p) => levelOf(p) < designation.level) : []

  const defaultManager = (designation: Designation | undefined, current = ''): string => {
    const options = managersFor(designation)
    if (current && options.some((p) => p.id === current)) return current
    if (presetManager && options.some((p) => p.id === presetManager.id)) return presetManager.id
    if (options.some((p) => p.id === viewer.userId)) return viewer.userId
    return options.length === 1 ? options[0].id : ''
  }

  const initialDesignation =
    givable.find((d) => d.id === preset.designationId) ?? givable.find((d) => d.code !== 'MD') ?? givable[0]
  const [designationId, setDesignationId] = useState(initialDesignation?.id ?? '')
  const [managerId, setManagerId] = useState(() => defaultManager(initialDesignation))
  const [regionId, setRegionId] = useState('')
  const [segmentId, setSegmentId] = useState(preset.segmentId ?? '')
  const [projectIds, setProjectIds] = useState<string[]>([])
  const [showPassword, setShowPassword] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const designation = givable.find((d) => d.id === designationId)
  const needsManager = !!designation && designation.code !== 'MD'
  const managerOptions = managersFor(designation)
  const manager = model.all.get(managerId)
  const managerRegionId = manager?.region?.id ?? null

  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { firstName: '', lastName: '', email: '', phone: '', employeeCode: '', password: '', dateOfJoining: '' },
  })
  const password = useWatch({ control, name: 'password' })

  const chooseDesignation = (id: string) => {
    const next = givable.find((d) => d.id === id)
    setDesignationId(id)
    setManagerId((current) => defaultManager(next, current))
    if (next?.territory !== 'REGION') setRegionId('')
    if (next?.territory !== 'SEGMENT') setSegmentId('')
    setFormError(null)
  }

  const chooseManager = (id: string) => {
    setManagerId(id)
    const nextRegion = model.all.get(id)?.region?.id ?? null
    // A segment must sit in the region of the person they report to.
    if (segmentId && nextRegion) {
      const region = regions.find((r) => r.id === nextRegion)
      if (!region?.segments.some((s) => s.id === segmentId)) setSegmentId('')
    }
    setFormError(null)
  }

  const onSubmit = (values: FormValues) => {
    if (!designation) return setFormError('Choose a designation')
    if (needsManager && !managerId) return setFormError('Choose who they report to')
    setFormError(null)
    create.mutate(
      {
        firstName: values.firstName,
        lastName: values.lastName,
        email: values.email,
        phone: values.phone,
        password: values.password,
        employeeCode: values.employeeCode || undefined,
        dateOfJoining: values.dateOfJoining || undefined,
        designationId: designation.id,
        managerId: needsManager ? managerId : undefined,
        regionId: designation.territory === 'REGION' && regionId ? regionId : undefined,
        segmentId: designation.territory === 'SEGMENT' && segmentId ? segmentId : undefined,
        projectIds: projectIds.length ? projectIds : undefined,
      },
      {
        onSuccess: () => {
          if (needsManager && managerId) ctx.revealPerson(managerId, designation.id)
          onClose()
        },
      },
    )
  }

  if (!givable.length) {
    return (
      <div className="flex flex-col items-start gap-4">
        <p className="text-sm text-slate-500">
          {presetManager
            ? `There is no designation you can give below ${presetManager.fullName}.`
            : 'Your designation does not let you add people.'}
        </p>
        <Button variant="ghost" onClick={onClose}>
          Close
        </Button>
      </div>
    )
  }

  const projectName = (id: string) => projects.find((p) => p.id === id)?.name ?? id

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Designation" required>
          <Select value={designationId} onChange={(e) => chooseDesignation(e.target.value)}>
            {givable.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </Select>
        </Field>

        {needsManager && (
          <Field
            label="Reports to"
            required
            className="sm:col-span-2"
            hint={managerOptions.length ? `Someone senior to a ${designation?.name} in your team` : undefined}
            error={!managerOptions.length ? `No one in your team can have a ${designation?.name} reporting to them` : undefined}
          >
            <PersonPicker
              people={managerOptions}
              value={managerId}
              onChange={chooseManager}
              placeholder="Choose who they report to"
              error={!!formError && !managerId}
            />
          </Field>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="First name" error={errors.firstName?.message} required>
          <Input {...register('firstName')} error={!!errors.firstName} autoComplete="off" />
        </Field>
        <Field label="Last name" error={errors.lastName?.message} required>
          <Input {...register('lastName')} error={!!errors.lastName} autoComplete="off" />
        </Field>
        <Field label="Email" error={errors.email?.message} required>
          <Input type="email" {...register('email')} error={!!errors.email} autoComplete="off" />
        </Field>
        <Field label="Mobile number" error={errors.phone?.message} required>
          <Input type="tel" placeholder="+919876543210" {...register('phone')} error={!!errors.phone} />
        </Field>
        <Field label="Employee code" error={errors.employeeCode?.message}>
          <Input {...register('employeeCode')} placeholder="Optional" error={!!errors.employeeCode} />
        </Field>
        <Field label="Date of joining">
          <Input type="date" {...register('dateOfJoining')} />
        </Field>
      </div>

      <Field
        label="Temporary password"
        error={errors.password?.message}
        required
        hint="At least 8 characters. Share it with them — they verify their email, then sign in with it."
      >
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1">
            <Input
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              {...register('password')}
              error={!!errors.password}
              rightIcon={
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              }
            />
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setValue('password', generatePassword(), { shouldValidate: true })
              setShowPassword(true)
            }}
          >
            <WandSparkles className="size-4" />
            Generate
          </Button>
          {showPassword && password && <CopyButton value={password} className="h-10" />}
        </div>
      </Field>

      {designation?.territory === 'REGION' && (
        <Field label="Region" hint="Optional — it can be set later. Everyone under them takes this region.">
          <RegionSelect regions={regions} value={regionId} onChange={setRegionId} canCreate={ctx.can('regions.manage')} />
        </Field>
      )}

      {designation?.territory === 'SEGMENT' && (
        <Field
          label="Segment"
          hint={
            managerRegionId
              ? `Optional — segments of ${manager?.region?.name}. Everyone under them takes this segment.`
              : 'Optional — it can be set later.'
          }
        >
          <SegmentSelect
            regions={regions}
            regionId={managerRegionId}
            value={segmentId}
            onChange={setSegmentId}
            canCreateIn={(id) => canManageSegmentsIn(ctx, id)}
          />
        </Field>
      )}

      {projects.length > 0 && (
        <Field label="Projects" hint="Optional — the projects they work on">
          <MultiSelect
            options={projects.map((p) => p.id)}
            value={projectIds}
            onChange={setProjectIds}
            formatLabel={projectName}
            placeholder="No projects"
            searchable
            searchPlaceholder="Search projects…"
          />
        </Field>
      )}

      <p className="flex items-start gap-2 rounded-xl bg-slate-50 px-3 py-2.5 text-xs text-slate-500">
        <Info className="mt-0.5 size-3.5 shrink-0" />
        Everyone above them is notified, and they see that you added this person.
      </p>

      {formError && <p className="text-sm font-medium text-rose-600">{formError}</p>}

      <div className="flex justify-end gap-2 pt-1">
        <Button type="button" variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" loading={create.isPending} disabled={needsManager && !managerOptions.length}>
          Add person
        </Button>
      </div>
    </form>
  )
}
