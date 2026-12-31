import { createContext, useContext } from 'react'
import type { Permission, Region, Viewer } from '@/types/access'
import type { ChartModel } from './tree-model'

/** What the Add-person modal opens with when started from a node or a box. */
export interface AddPreset {
  managerId?: string
  designationId?: string
  segmentId?: string
}

export interface OrgChartContextValue {
  model: ChartModel
  viewer: Viewer
  regions: Region[]
  /** `tree` on wide screens; an indented vertical list on phones. */
  layout: 'tree' | 'list'
  can: (permission: Permission) => boolean
  viewerRegionId: string | null
  /** Per parent: the one designation box that is open (accordion). */
  openBoxes: Record<string, string>
  toggleBox: (parentId: string, key: string) => void
  /** People rows (inside boxes) that show their own boxes. */
  expanded: ReadonlySet<string>
  toggleExpanded: (id: string) => void
  /** Tree nodes whose branch is folded away. */
  collapsed: ReadonlySet<string>
  toggleCollapsed: (id: string) => void
  searching: boolean
  matches: ReadonlySet<string>
  reveal: ReadonlySet<string>
  openPerson: (id: string) => void
  addPerson: (preset: AddPreset) => void
  /** Opens the boxes and rows needed for this person to be on screen; `openBox` also opens one of their own boxes. */
  revealPerson: (id: string, openBox?: string) => void
}

export const OrgChartContext = createContext<OrgChartContextValue | null>(null)

export function useChartView(): OrgChartContextValue {
  const value = useContext(OrgChartContext)
  if (!value) throw new Error('useChartView must be used inside the Team page')
  return value
}

/** May the viewer add segments to this region? RSHs only in their own region; MD / system admin anywhere. */
export function canManageSegmentsIn(ctx: Pick<OrgChartContextValue, 'can' | 'viewer' | 'viewerRegionId'>, regionId: string | null | undefined) {
  if (!regionId || !ctx.can('segments.manage')) return false
  return ctx.viewer.orgWide || ctx.viewer.isSystemAdmin || regionId === ctx.viewerRegionId
}
