import { useMemo } from 'react'
import { useAssignablePeople as useAssignablePeopleQuery } from './use-people'
import type { AssignablePerson } from '@/types/access'

export interface AssignableGroup {
  label: string
  candidates: { id: string; label: string }[]
}

/** Nobody is a "peer" to hand over to any more: leads move within the viewer's own team. */
const NO_PEERS: ReadonlySet<string> = new Set()

/**
 * Everyone the viewer may hand leads to (GET /people/assignable — themselves
 * and their team; the whole organization for the MD / system admin), grouped
 * for a picker by designation, most senior first. The viewer comes first.
 */
export function groupAssignable(people: AssignablePerson[]): AssignableGroup[] {
  const self = people.filter((p) => p.isSelf)
  const byLevel = new Map<number, { label: string; people: AssignablePerson[] }>()
  for (const p of people) {
    if (p.isSelf) continue
    const level = p.designation?.level ?? Number.MAX_SAFE_INTEGER
    const group = byLevel.get(level) ?? { label: p.designation?.name ?? 'No designation', people: [] }
    group.people.push(p)
    byLevel.set(level, group)
  }
  const groups: AssignableGroup[] = []
  if (self.length > 0) {
    groups.push({
      label: 'You',
      candidates: self.map((p) => ({
        id: p.id,
        label: `${p.fullName} (you${p.designation ? ` · ${p.designation.name}` : ''})`,
      })),
    })
  }
  for (const [, g] of [...byLevel.entries()].sort(([a], [b]) => a - b)) {
    groups.push({
      label: g.label,
      candidates: [...g.people]
        .sort((a, b) => a.fullName.localeCompare(b.fullName))
        .map((p) => ({ id: p.id, label: p.designation ? `${p.fullName} (${p.designation.name})` : p.fullName })),
    })
  }
  return groups
}

/**
 * Who the signed-in user may hand leads to, grouped for a picker. `peerIds`
 * is kept for the pickers' handover wording and is always empty now that
 * leads only move inside the viewer's own team.
 */
export function useAssignablePeople(enabled = true): { groups: AssignableGroup[]; peerIds: ReadonlySet<string> } {
  const { data } = useAssignablePeopleQuery(enabled)
  const groups = useMemo(() => groupAssignable(data ?? []), [data])
  return { groups, peerIds: NO_PEERS }
}
