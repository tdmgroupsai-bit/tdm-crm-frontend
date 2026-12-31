import { AnimatePresence, motion } from 'framer-motion'
import { ChevronRight, Plus, UserX } from 'lucide-react'
import { Avatar } from '@/components/ui/avatar'
import { cn } from '@/lib/utils'
import type { Designation, OrgChartPerson } from '@/types/access'
import { useChartView } from './org-chart-context'
import { StatusChips } from './person-chips'
import {
  NO_DESIGNATION,
  addableUnder,
  addedByText,
  isStructural,
  levelOf,
  missingHeaded,
  pluralLabel,
  toneFor,
  vacancyText,
} from './tree-model'

/** Dashed note for a level that is missing between a manager and their reports. */
export function VacancyMarker({ missing, className }: { missing: Designation[]; className?: string }) {
  return (
    <div
      className={cn(
        'flex items-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50/60 px-2.5 py-1.5 text-[11px] font-medium text-slate-500',
        className,
      )}
    >
      <UserX className="size-3.5 shrink-0" />
      <span>{vacancyText(missing)}</span>
    </div>
  )
}

/**
 * The stack of designation boxes under a person: one box per lower
 * (non-tree) designation that has people reporting to them, plus empty boxes
 * for designations the viewer may add there. Closed by default, one open at
 * a time per person.
 */
export function DesignationBoxes({ parent, className }: { parent: OrgChartPerson; className?: string }) {
  const ctx = useChartView()
  const { model } = ctx
  const parentLevel = levelOf(parent)

  const groups = new Map<string, OrgChartPerson[]>()
  for (const kid of model.children.get(parent.id) ?? []) {
    if (isStructural(model, kid.designation)) continue
    const key = kid.designation?.id ?? NO_DESIGNATION
    const list = groups.get(key)
    if (list) list.push(kid)
    else groups.set(key, [kid])
  }

  const addable = new Set(addableUnder(model, ctx.viewer, parent).map((d) => d.id))
  // Empty "add" boxes only where nothing tree-shaped sits below (SSH and under);
  // higher up, the card's "Add person" covers it without a wall of empty boxes.
  const showEmpty = parentLevel >= model.structuralMaxLevel
  const boxes = model.designations.filter(
    (d) => d.level > parentLevel && !isStructural(model, d) && (groups.has(d.id) || (showEmpty && addable.has(d.id))),
  )
  const unassigned = groups.get(NO_DESIGNATION)
  if (!boxes.length && !unassigned) return null

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {boxes.map((d) => (
        <DesignationBox
          key={d.id}
          parent={parent}
          designation={d}
          people={groups.get(d.id) ?? []}
          canAdd={addable.has(d.id)}
        />
      ))}
      {unassigned && <DesignationBox parent={parent} designation={null} people={unassigned} canAdd={false} />}
    </div>
  )
}

function DesignationBox({
  parent,
  designation,
  people,
  canAdd,
}: {
  parent: OrgChartPerson
  designation: Designation | null
  people: OrgChartPerson[]
  canAdd: boolean
}) {
  const ctx = useChartView()
  const key = designation?.id ?? NO_DESIGNATION
  const count = people.length
  const empty = count === 0
  const searchHit = ctx.searching && people.some((p) => ctx.matches.has(p.id) || ctx.reveal.has(p.id))
  const open = !empty && (ctx.openBoxes[parent.id] === key || searchHit)
  const missing = designation ? missingHeaded(ctx.model, levelOf(parent), designation.level) : []
  const label = designation ? pluralLabel(designation) : 'No designation'

  return (
    <div
      className={cn(
        'rounded-xl transition-shadow',
        empty ? 'border border-dashed border-slate-300' : 'bg-surface ring-1 ring-inset ring-slate-200',
        open && 'shadow-sm ring-brand-300',
      )}
    >
      <div className="flex items-center gap-1 pr-1">
        <button
          type="button"
          disabled={empty}
          aria-expanded={open}
          onClick={() => ctx.toggleBox(parent.id, key)}
          className="flex min-w-0 flex-1 items-center gap-2 py-1.5 pl-2.5 text-left disabled:cursor-default"
          title={designation ? `${pluralLabel(designation)} reporting to ${parent.fullName}` : undefined}
        >
          <ChevronRight
            className={cn('size-3.5 shrink-0 text-slate-400 transition-transform', open && 'rotate-90', empty && 'invisible')}
          />
          <span className={cn('size-2 shrink-0 rounded-full', toneFor(designation?.level).dot)} />
          <span className={cn('truncate text-xs font-semibold', empty ? 'text-slate-400' : 'text-slate-700')}>{label}</span>
          <span
            className={cn(
              'shrink-0 rounded-full px-1.5 text-[11px] font-semibold',
              empty ? 'text-slate-400' : 'bg-slate-100 text-slate-600',
            )}
          >
            {count}
          </span>
          {missing.length > 0 && !empty && (
            <span className="truncate text-[10px] font-medium text-amber-700" title={vacancyText(missing)}>
              reporting directly
            </span>
          )}
        </button>
        {canAdd && designation && (
          <button
            type="button"
            onClick={() => ctx.addPerson({ managerId: parent.id, designationId: designation.id })}
            title={`Add a ${designation.name} reporting to ${parent.fullName}`}
            aria-label={`Add a ${designation.name}`}
            className="flex size-7 shrink-0 items-center justify-center rounded-lg text-brand-600 transition-colors hover:bg-brand-50"
          >
            <Plus className="size-4" />
          </button>
        )}
      </div>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
          >
            <div className="flex flex-col gap-0.5 border-t border-slate-100 p-1.5">
              {missing.length > 0 && <VacancyMarker missing={missing} className="mb-1" />}
              {people.map((p) => (
                <PersonRow key={p.id} person={p} />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/** A person inside a box; expanding it shows their own boxes. */
function PersonRow({ person }: { person: OrgChartPerson }) {
  const ctx = useChartView()
  const { model } = ctx
  const hasReports = (model.children.get(person.id)?.length ?? 0) > 0
  const canAddBelow = addableUnder(model, ctx.viewer, person).some((d) => !isStructural(model, d))
  const expandable = hasReports || canAddBelow
  const expanded = expandable && (ctx.expanded.has(person.id) || (ctx.searching && ctx.reveal.has(person.id)))
  const matched = ctx.matches.has(person.id)
  const isMe = person.id === ctx.viewer.userId
  const territory = person.segment?.name ?? person.region?.name
  const teamSize = model.teamSize.get(person.id) ?? 0
  const showLeads = person.openLeads > 0 || !!person.designation?.receivesLeads

  return (
    <div>
      <div
        data-person-id={person.id}
        title={addedByText(person)}
        className={cn(
          'flex items-center gap-1 rounded-lg py-1 pl-0.5 pr-1.5 transition-colors hover:bg-slate-50',
          matched && 'bg-amber-50 ring-1 ring-inset ring-amber-400 hover:bg-amber-50',
          !person.isActive && 'opacity-60',
        )}
      >
        <button
          type="button"
          disabled={!expandable}
          onClick={() => ctx.toggleExpanded(person.id)}
          aria-expanded={expanded}
          aria-label={expanded ? `Hide ${person.fullName}'s team` : `Show ${person.fullName}'s team`}
          className="flex size-6 shrink-0 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-600 disabled:invisible"
        >
          <ChevronRight className={cn('size-3.5 transition-transform', expanded && 'rotate-90')} />
        </button>
        <button
          type="button"
          onClick={() => ctx.openPerson(person.id)}
          className="flex min-w-0 flex-1 items-center gap-2 text-left"
        >
          <Avatar firstName={person.firstName} lastName={person.lastName} size="sm" />
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-1.5">
              <span className="truncate text-[13px] font-medium text-slate-800">{person.fullName}</span>
              {isMe && <span className="shrink-0 rounded bg-brand-50 px-1 text-[10px] font-semibold text-brand-700">You</span>}
            </span>
            <span className="block truncate text-[11px] text-slate-400">
              {[territory, teamSize > 0 ? `${teamSize} in team` : null].filter(Boolean).join(' · ') || person.designation?.name}
            </span>
          </span>
        </button>
        <span className="flex shrink-0 items-center gap-1">
          {(!person.isActive || !person.isVerified) && (
            <span className="hidden sm:contents">
              <StatusChips person={{ ...person, isSystemAdmin: false }} />
            </span>
          )}
          {showLeads && (
            <span
              className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-slate-600"
              title="Open leads"
            >
              {person.openLeads}
            </span>
          )}
        </span>
      </div>
      {expanded && (
        <div className="ml-3 mt-1 border-l border-slate-200 pb-1 pl-2">
          <DesignationBoxes parent={person} />
        </div>
      )}
    </div>
  )
}
