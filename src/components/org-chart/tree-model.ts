import type { Designation, OrgChart, OrgChartPerson, Viewer } from '@/types/access'

/**
 * The org chart as the Team page draws it, built from the flat `people` list
 * of GET /people/org-chart.
 *
 * - The top of the tree (MD, Directors, RSHs, SSHs: every designation down to
 *   the most junior one with a territory) is "structural". It is drawn as a
 *   top-down tree, with each RSH's region segments as their own nodes.
 * - Everyone below that sits in collapsible "designation boxes" under the
 *   person they report to.
 */

/** Levels whose absence leaves people "reporting directly" (mirrors the backend). */
export const HEADED_CODES = new Set(['DIRECTOR', 'RSH', 'SSH'])
/** Box key for people without a designation. */
export const NO_DESIGNATION = 'none'
/** Below this many characters the search box does nothing. */
export const MIN_SEARCH = 2

export interface ChartModel {
  /** Everyone in the chart, including deactivated people the toggle hides. */
  all: Map<string, OrgChartPerson>
  /** The people drawn right now. */
  visible: OrgChartPerson[]
  /** Effective parent → visible reports (hidden managers are skipped over). */
  children: Map<string, OrgChartPerson[]>
  parentOf: Map<string, string | null>
  roots: OrgChartPerson[]
  /** Visible people in drawing order (depth first). */
  order: string[]
  /** Visible people under each person, at any depth. */
  teamSize: Map<string, number>
  /** Most senior first. */
  designations: Designation[]
  /** Designations at or above this level are drawn as tree nodes. */
  structuralMaxLevel: number
  headed: Designation[]
}

export function levelOf(person: { designation: Designation | null } | null | undefined): number {
  return person?.designation?.level ?? 99
}

export function byPersonOrder(a: OrgChartPerson, b: OrgChartPerson) {
  return levelOf(a) - levelOf(b) || a.fullName.localeCompare(b.fullName)
}

export function buildModel(chart: OrgChart, showInactive: boolean): ChartModel {
  const designations = [...chart.designations].sort((a, b) => a.level - b.level)
  const territorial = designations.filter((d) => d.territory !== 'NONE')
  const headedLevels = designations.filter((d) => HEADED_CODES.has(d.code)).map((d) => d.level)
  const structuralMaxLevel = territorial.length
    ? Math.max(...territorial.map((d) => d.level))
    : Math.max(0, ...headedLevels)
  const headed = designations.filter((d) => HEADED_CODES.has(d.code) || d.territory !== 'NONE')

  const all = new Map(chart.people.map((p) => [p.id, p]))
  const visible = chart.people.filter((p) => showInactive || p.isActive || p.id === chart.viewer.userId)
  const visibleIds = new Set(visible.map((p) => p.id))

  const parentOf = new Map<string, string | null>()
  for (const p of visible) {
    let managerId = p.managerId
    let guard = 0
    while (managerId && !visibleIds.has(managerId) && guard++ < 64) managerId = all.get(managerId)?.managerId ?? null
    parentOf.set(p.id, managerId && visibleIds.has(managerId) && managerId !== p.id ? managerId : null)
  }

  const children = new Map<string, OrgChartPerson[]>()
  const roots: OrgChartPerson[] = []
  for (const p of visible) {
    const parentId = parentOf.get(p.id)
    if (!parentId) {
      roots.push(p)
      continue
    }
    const list = children.get(parentId)
    if (list) list.push(p)
    else children.set(parentId, [p])
  }
  for (const list of children.values()) list.sort(byPersonOrder)
  roots.sort((a, b) =>
    a.id === chart.viewer.userId ? -1 : b.id === chart.viewer.userId ? 1 : byPersonOrder(a, b),
  )

  const order: string[] = []
  const teamSize = new Map<string, number>()
  const seen = new Set<string>()
  const walk = (person: OrgChartPerson): number => {
    if (seen.has(person.id)) return 0
    seen.add(person.id)
    order.push(person.id)
    let size = 0
    for (const child of children.get(person.id) ?? []) size += 1 + walk(child)
    teamSize.set(person.id, size)
    return size
  }
  for (const root of roots) walk(root)

  return { all, visible, children, parentOf, roots, order, teamSize, designations, structuralMaxLevel, headed }
}

export function isStructural(model: ChartModel, designation: Designation | null | undefined): boolean {
  return !!designation && designation.level <= model.structuralMaxLevel
}

/** Headed designations between a manager and their report, e.g. an SRM under an RSH skips the SSH. */
export function missingHeaded(model: ChartModel, managerLevel: number, reportLevel: number): Designation[] {
  return model.headed.filter((d) => d.level > managerLevel && d.level < reportLevel)
}

export function vacancyText(missing: Designation[]): string {
  const names = missing.map((d) => d.name)
  const joined = names.length > 1 ? `${names.slice(0, -1).join(', ')} or ${names[names.length - 1]}` : names[0]
  return `No ${joined} — reporting directly`
}

/** May the viewer give this designation to someone? */
export function canGive(viewer: Viewer, designation: Designation): boolean {
  return viewer.isSystemAdmin || (viewer.level !== null && designation.level > viewer.level)
}

/** Designations the viewer may add as a direct report of this person. */
export function addableUnder(model: ChartModel, viewer: Viewer, person: OrgChartPerson): Designation[] {
  if (!person.isActive || !person.canAddUnder || !person.designation) return []
  return model.designations.filter((d) => d.code !== 'MD' && d.level > person.designation!.level && canGive(viewer, d))
}

/** The person and everyone under them, from the real reporting lines (hidden people included). */
export function subtreeIds(people: Iterable<OrgChartPerson>, rootId: string): Set<string> {
  const kids = new Map<string, string[]>()
  for (const p of people) {
    if (!p.managerId) continue
    const list = kids.get(p.managerId)
    if (list) list.push(p.id)
    else kids.set(p.managerId, [p.id])
  }
  const out = new Set<string>([rootId])
  const stack = [rootId]
  while (stack.length) {
    const id = stack.pop()!
    for (const kid of kids.get(id) ?? []) {
      if (out.has(kid)) continue
      out.add(kid)
      stack.push(kid)
    }
  }
  return out
}

export interface SearchResult {
  matches: Set<string>
  /** Ancestors of a match: their boxes open and rows expand so the match shows. */
  reveal: Set<string>
  first: string | null
}

export const NO_SEARCH: SearchResult = { matches: new Set(), reveal: new Set(), first: null }

export function searchPeople(model: ChartModel, query: string): SearchResult {
  const needle = query.trim().toLowerCase()
  if (needle.length < MIN_SEARCH) return NO_SEARCH
  const digits = needle.replace(/\D/g, '')
  const matches = new Set<string>()
  for (const p of model.visible) {
    const text = [p.fullName, p.email, p.employeeCode ?? ''].join(' ').toLowerCase()
    const phoneHit = digits.length >= 3 && !!p.phone && p.phone.replace(/\D/g, '').includes(digits)
    if (text.includes(needle) || phoneHit) matches.add(p.id)
  }
  const reveal = new Set<string>()
  for (const id of matches) {
    let parent = model.parentOf.get(id) ?? null
    let guard = 0
    while (parent && !reveal.has(parent) && guard++ < 64) {
      reveal.add(parent)
      parent = model.parentOf.get(parent) ?? null
    }
  }
  return { matches, reveal, first: model.order.find((id) => matches.has(id)) ?? null }
}

const PLURAL: Record<string, string> = {
  MD: 'Managing Directors',
  DIRECTOR: 'Directors',
  RSH: 'Regional Sales Heads',
  SSH: 'Segment Sales Heads',
  SRM: 'Senior RMs',
  RM: 'RMs',
  SSE: 'SSEs',
  SE: 'SEs',
}

const SHORT: Record<string, string> = {
  MD: 'MD',
  DIRECTOR: 'Director',
  RSH: 'RSH',
  SSH: 'SSH',
  SRM: 'Senior RM',
  RM: 'RM',
  SSE: 'SSE',
  SE: 'SE',
}

/** "Senior RMs", "SSEs" … for box headers. */
export function pluralLabel(designation: Designation): string {
  if (PLURAL[designation.code]) return PLURAL[designation.code]
  const name = designation.name
  if (/s$/i.test(name)) return name
  return /[^aeiou]y$/i.test(name) ? `${name.slice(0, -1)}ies` : `${name}s`
}

export function shortLabel(designation: Designation): string {
  return SHORT[designation.code] ?? designation.name
}

const TONES = [
  { chip: 'bg-violet-50 text-violet-700 ring-violet-600/20', dot: 'bg-violet-500' },
  { chip: 'bg-sky-50 text-sky-700 ring-sky-600/20', dot: 'bg-sky-500' },
  { chip: 'bg-brand-50 text-brand-700 ring-brand-600/20', dot: 'bg-brand-500' },
  { chip: 'bg-amber-50 text-amber-700 ring-amber-600/20', dot: 'bg-amber-500' },
  { chip: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20', dot: 'bg-emerald-500' },
  { chip: 'bg-orange-50 text-orange-700 ring-orange-600/20', dot: 'bg-orange-500' },
  { chip: 'bg-rose-50 text-rose-700 ring-rose-600/20', dot: 'bg-rose-500' },
  { chip: 'bg-slate-100 text-slate-600 ring-slate-500/10', dot: 'bg-slate-400' },
]

/** A colour per designation level, used for chips and box dots. */
export function toneFor(level: number | null | undefined) {
  if (!level || level < 1) return TONES[TONES.length - 1]
  return TONES[Math.min(level, TONES.length) - 1]
}

export function addedByText(person: Pick<OrgChartPerson, 'addedBy'>): string | undefined {
  if (!person.addedBy) return undefined
  return `Added by ${person.addedBy.name}${person.addedBy.designationName ? ` (${person.addedBy.designationName})` : ''}`
}

/** 12 characters with upper, lower and digits — shown once so it can be handed over. */
export function generatePassword(length = 12): string {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
  const lower = 'abcdefghijkmnopqrstuvwxyz'
  const digits = '23456789'
  const symbols = '@#$%&*!'
  const all = upper + lower + digits + symbols
  const random = new Uint32Array(length)
  crypto.getRandomValues(random)
  const chars = Array.from(random, (n) => all[n % all.length])
  // Guarantee one of each kind in fixed slots, then shuffle.
  chars[0] = upper[random[0] % upper.length]
  chars[1] = lower[random[1] % lower.length]
  chars[2] = digits[random[2] % digits.length]
  chars[3] = symbols[random[3] % symbols.length]
  for (let i = chars.length - 1; i > 0; i--) {
    const j = random[i] % (i + 1)
    ;[chars[i], chars[j]] = [chars[j], chars[i]]
  }
  return chars.join('')
}
