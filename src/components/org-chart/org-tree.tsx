import { type ReactNode, useState } from 'react'
import { ChevronDown, Layers, Plus, UserPlus, UserX } from 'lucide-react'
import { Avatar } from '@/components/ui/avatar'
import { useCreateSegment } from '@/hooks/queries/use-people'
import { cn } from '@/lib/utils'
import type { Designation, OrgChartPerson, SegmentSummary } from '@/types/access'
import { useChartCache } from './chart-cache'
import { DesignationBoxes } from './designation-boxes'
import { InlineNameForm } from './inline-name-form'
import { canManageSegmentsIn, useChartView } from './org-chart-context'
import { PersonMetaChips } from './person-chips'
import { TreeChildren, type TreeItem } from './tree-children'
import {
  addableUnder,
  addedByText,
  isStructural,
  levelOf,
  missingHeaded,
  pluralLabel,
  shortLabel,
  toneFor,
  vacancyText,
} from './tree-model'

const NO_SEGMENT = 'no-segment'

/** The whole chart: every root side by side (tree) or stacked (phones). */
export function OrgTree() {
  const { model, layout } = useChartView()
  if (layout === 'list') {
    return (
      <div className="flex flex-col gap-6">
        {model.roots.map((root) => (
          <PersonBranch key={root.id} person={root} />
        ))}
      </div>
    )
  }
  return (
    <div className="scrollbar-thin overflow-x-auto">
      <div className="mx-auto flex w-max min-w-full items-start justify-center gap-10 px-4 pb-8 pt-2">
        {model.roots.map((root) => (
          <PersonBranch key={root.id} person={root} />
        ))}
      </div>
    </div>
  )
}

/** A tree node: the person's card, their designation boxes, then the branches below them. */
function PersonBranch({ person }: { person: OrgChartPerson }) {
  const ctx = useChartView()
  const items = useBranchItems(person)
  const folded = ctx.collapsed.has(person.id) && !(ctx.searching && ctx.reveal.has(person.id))

  return (
    <div className={cn('flex flex-col', ctx.layout === 'tree' ? 'items-center' : 'items-stretch')}>
      <div className={ctx.layout === 'tree' ? 'w-72' : 'w-full'}>
        <PersonNodeCard person={person} branchCount={items.length} folded={folded} />
        <DesignationBoxes parent={person} className="mt-2" />
      </div>
      {!folded && <TreeChildren items={items} />}
    </div>
  )
}

/**
 * The tree-shaped part below a person: their region's segments (for an RSH),
 * the senior people reporting to them, and dashed "No X — reporting directly"
 * nodes over people who skip a level.
 */
function useBranchItems(person: OrgChartPerson): TreeItem[] {
  const { model, regions } = useChartView()
  const parentLevel = levelOf(person)
  const kids = (model.children.get(person.id) ?? []).filter((k) => isStructural(model, k.designation))
  const items: TreeItem[] = []
  let rest = kids

  if (person.designation?.territory === 'REGION') {
    const segmentKids = kids.filter((k) => k.designation?.territory === 'SEGMENT')
    rest = kids.filter((k) => k.designation?.territory !== 'SEGMENT')
    const region = person.region ? regions.find((r) => r.id === person.region!.id) : undefined
    const groups = new Map<string, { segment: SegmentSummary | null; people: OrgChartPerson[] }>()
    for (const segment of region?.segments ?? []) {
      if (segment.isActive !== false || segmentKids.some((k) => k.segment?.id === segment.id)) {
        groups.set(segment.id, { segment, people: [] })
      }
    }
    for (const kid of segmentKids) {
      const key = kid.segment?.id ?? NO_SEGMENT
      const group = groups.get(key)
      if (group) group.people.push(kid)
      else groups.set(key, { segment: kid.segment, people: [kid] })
    }
    for (const [key, group] of groups) {
      items.push({ key: `segment:${key}`, node: <SegmentNode rsh={person} segment={group.segment} people={group.people} /> })
    }
  }

  const gaps = new Map<string, { missing: Designation[]; people: OrgChartPerson[] }>()
  for (const kid of rest) {
    const missing = missingHeaded(model, parentLevel, levelOf(kid))
    if (!missing.length) {
      items.push({ key: kid.id, node: <PersonBranch person={kid} /> })
      continue
    }
    const key = missing.map((d) => d.id).join('+')
    const gap = gaps.get(key)
    if (gap) gap.people.push(kid)
    else gaps.set(key, { missing, people: [kid] })
  }
  for (const [key, gap] of gaps) {
    items.push({ key: `gap:${key}`, node: <VacancyNode missing={gap.missing} people={gap.people} /> })
  }
  return items
}

/** One of an RSH's region segments, with the SSH(s) heading it below. */
function SegmentNode({
  rsh,
  segment,
  people,
}: {
  rsh: OrgChartPerson
  segment: SegmentSummary | null
  people: OrgChartPerson[]
}) {
  const ctx = useChartView()
  const head = ctx.model.designations.find((d) => d.territory === 'SEGMENT')
  const canAddHead = !!segment && !!head && addableUnder(ctx.model, ctx.viewer, rsh).some((d) => d.id === head.id)
  const label = head ? (people.length === 1 ? shortLabel(head) : pluralLabel(head)) : 'people'

  return (
    <div className={cn('flex flex-col', ctx.layout === 'tree' ? 'items-center' : 'items-stretch')}>
      <div
        className={cn(
          'flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-2 ring-1 ring-inset ring-amber-600/20',
          ctx.layout === 'tree' ? 'w-56' : 'w-full',
          segment?.isActive === false && 'opacity-60',
        )}
      >
        <Layers className="size-4 shrink-0 text-amber-700" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-amber-800">{segment?.name ?? 'No segment set'}</span>
          <span className="block truncate text-[11px] text-amber-700">
            {people.length ? `${people.length} ${label}` : `No ${head?.name ?? 'head'} yet`}
          </span>
        </span>
        {canAddHead && segment && head && (
          <button
            type="button"
            onClick={() => ctx.addPerson({ managerId: rsh.id, designationId: head.id, segmentId: segment.id })}
            title={`Add a ${head.name} for ${segment.name}`}
            aria-label={`Add a ${head.name} for ${segment.name}`}
            className="flex size-7 shrink-0 items-center justify-center rounded-lg text-amber-700 transition-colors hover:bg-amber-100"
          >
            <Plus className="size-4" />
          </button>
        )}
      </div>
      <TreeChildren items={people.map((p) => ({ key: p.id, node: <PersonBranch person={p} /> }))} />
    </div>
  )
}

/** Dashed placeholder for a missing level, with the people reporting past it below. */
function VacancyNode({ missing, people }: { missing: Designation[]; people: OrgChartPerson[] }) {
  const { layout } = useChartView()
  return (
    <div className={cn('flex flex-col', layout === 'tree' ? 'items-center' : 'items-stretch')}>
      <div
        className={cn(
          'flex items-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/60 px-3 py-2 text-xs font-medium text-slate-500',
          layout === 'tree' ? 'w-72' : 'w-full',
        )}
      >
        <UserX className="size-4 shrink-0" />
        <span>{vacancyText(missing)}</span>
      </div>
      <TreeChildren items={people.map((p) => ({ key: p.id, node: <PersonBranch person={p} /> }))} />
    </div>
  )
}

function PersonNodeCard({
  person,
  branchCount,
  folded,
}: {
  person: OrgChartPerson
  branchCount: number
  folded: boolean
}) {
  const ctx = useChartView()
  const [addingSegment, setAddingSegment] = useState(false)
  const createSegment = useCreateSegment()
  const cache = useChartCache()
  const isMe = person.id === ctx.viewer.userId
  const matched = ctx.matches.has(person.id)
  const addable = addableUnder(ctx.model, ctx.viewer, person)
  const regionId = person.region?.id ?? null
  const segmentButton =
    person.isActive && person.designation?.territory === 'REGION' && canManageSegmentsIn(ctx, regionId)
  const teamSize = ctx.model.teamSize.get(person.id) ?? 0

  return (
    <div
      data-person-id={person.id}
      title={addedByText(person)}
      className={cn(
        'rounded-2xl bg-surface p-3 shadow-[0_1px_2px_rgb(0_51_51/0.06)] ring-1 ring-slate-200 transition hover:shadow-md hover:ring-brand-300',
        isMe && 'ring-2 ring-brand-400',
        matched && 'bg-amber-50 ring-2 ring-amber-400',
        !person.isActive && 'opacity-60',
      )}
    >
      <button type="button" onClick={() => ctx.openPerson(person.id)} className="flex w-full items-start gap-3 text-left">
        <Avatar firstName={person.firstName} lastName={person.lastName} />
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5">
            <span className="truncate text-sm font-semibold text-slate-900">{person.fullName}</span>
            {isMe && <span className="shrink-0 rounded bg-brand-50 px-1.5 text-[10px] font-semibold text-brand-700">You</span>}
          </span>
          <span className={cn('mt-0.5 block truncate text-xs font-medium', toneFor(person.designation?.level).chip, 'bg-transparent ring-0')}>
            {person.designation?.name ?? 'No designation'}
          </span>
        </span>
      </button>

      <div className="mt-2 flex flex-wrap items-center gap-1">
        <PersonMetaChips person={person} openLeads={person.openLeads} teamSize={teamSize} />
      </div>

      {(addable.length > 0 || segmentButton || branchCount > 0) && (
        <div className="mt-2.5 flex flex-wrap items-center gap-1 border-t border-slate-100 pt-2">
          {addable.length > 0 && (
            <CardAction onClick={() => ctx.addPerson({ managerId: person.id })} title={`Add someone reporting to ${person.fullName}`}>
              <UserPlus className="size-3.5" />
              Add person
            </CardAction>
          )}
          {segmentButton && !addingSegment && (
            <CardAction onClick={() => setAddingSegment(true)} title={`Add a segment to ${person.region?.name}`}>
              <Plus className="size-3.5" />
              Segment
            </CardAction>
          )}
          {branchCount > 0 && (
            <CardAction
              onClick={() => ctx.toggleCollapsed(person.id)}
              title={folded ? 'Show the branches below' : 'Fold the branches below'}
              className="ml-auto"
            >
              <ChevronDown className={cn('size-3.5 transition-transform', folded && '-rotate-90')} />
              {folded ? 'Show' : 'Fold'}
            </CardAction>
          )}
        </div>
      )}

      {addingSegment && regionId && (
        <InlineNameForm
          size="sm"
          className="mt-2"
          placeholder={`New segment in ${person.region?.name}`}
          loading={createSegment.isPending}
          onCancel={() => setAddingSegment(false)}
          onSubmit={(name) =>
            createSegment.mutate(
              { regionId, name },
              {
                onSuccess: (segment) => {
                  cache.addSegment(regionId, { id: segment.id, name: segment.name, isActive: true })
                  setAddingSegment(false)
                },
              },
            )
          }
        />
      )}
    </div>
  )
}

function CardAction({
  children,
  onClick,
  title,
  className,
}: {
  children: ReactNode
  onClick: () => void
  title?: string
  className?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className={cn(
        'inline-flex h-7 items-center gap-1 rounded-lg px-2 text-[11px] font-semibold text-brand-700 transition-colors hover:bg-brand-50',
        className,
      )}
    >
      {children}
    </button>
  )
}
