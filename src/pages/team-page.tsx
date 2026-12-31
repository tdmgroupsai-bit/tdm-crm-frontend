import { useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react'
import { ChevronsDownUp, CircleAlert, Network, Search, UserPlus, X } from 'lucide-react'
import { PageHeader } from '@/components/ui/page-header'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Toggle } from '@/components/ui/toggle'
import { EmptyState } from '@/components/ui/empty-state'
import { PageLoader } from '@/components/ui/spinner'
import { AddPersonModal } from '@/components/org-chart/add-person-modal'
import { type AddPreset, OrgChartContext, type OrgChartContextValue } from '@/components/org-chart/org-chart-context'
import { OrgTree } from '@/components/org-chart/org-tree'
import { PersonDrawer } from '@/components/org-chart/person-drawer'
import {
  MIN_SEARCH,
  NO_SEARCH,
  addableUnder,
  buildModel,
  isStructural,
  pluralLabel,
  searchPeople,
  shortLabel,
  toneFor,
} from '@/components/org-chart/tree-model'
import { useMediaQuery } from '@/components/org-chart/use-media-query'
import { useOrgChart } from '@/hooks/queries/use-people'
import { useAccess } from '@/hooks/use-access'
import { extractErrorMessage } from '@/lib/api-client'
import { cn } from '@/lib/utils'
import type { Permission } from '@/types/access'

export function TeamPage() {
  const access = useAccess()
  const { data: chart, isLoading, isError, error, refetch, isRefetching } = useOrgChart()
  const wide = useMediaQuery('(min-width: 768px)')

  const [showInactive, setShowInactive] = useState(false)
  const [query, setQuery] = useState('')
  const deferredQuery = useDeferredValue(query)
  const [openBoxes, setOpenBoxes] = useState<Record<string, string>>({})
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set())
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set())
  const [drawerId, setDrawerId] = useState<string | null>(null)
  const [addPreset, setAddPreset] = useState<AddPreset | null>(null)

  const model = useMemo(() => (chart ? buildModel(chart, showInactive) : null), [chart, showInactive])
  const search = useMemo(() => (model ? searchPeople(model, deferredQuery) : NO_SEARCH), [model, deferredQuery])
  const searching = deferredQuery.trim().length >= MIN_SEARCH

  const toggleIn = (set: Set<string>, id: string) => {
    const next = new Set(set)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    return next
  }

  const revealPerson = useCallback(
    (id: string, openBox?: string) => {
      if (!model) return
      const boxes: Record<string, string> = {}
      const rows: string[] = []
      const branches: string[] = []
      let childId = id
      let parentId = model.parentOf.get(id) ?? null
      let guard = 0
      while (parentId && guard++ < 64) {
        const child = model.all.get(childId)
        if (child && !isStructural(model, child.designation)) {
          boxes[parentId] = child.designation?.id ?? 'none'
          rows.push(childId)
        }
        branches.push(parentId)
        childId = parentId
        parentId = model.parentOf.get(parentId) ?? null
      }
      if (openBox) {
        boxes[id] = openBox
        rows.push(id)
      }
      setOpenBoxes((prev) => ({ ...prev, ...boxes }))
      setExpanded((prev) => new Set([...prev, ...rows]))
      setCollapsed((prev) => {
        const next = new Set(prev)
        for (const b of [...branches, id]) next.delete(b)
        return next
      })
    },
    [model],
  )

  const mePermissions = access.me?.permissions
  const can = useCallback(
    (permission: Permission) =>
      !!chart &&
      (chart.viewer.isSystemAdmin || chart.viewer.permissions.includes(permission) || !!mePermissions?.includes(permission)),
    [chart, mePermissions],
  )
  const meRegionId = access.me?.region?.id ?? null

  const closeDrawer = useCallback(() => setDrawerId(null), [])
  const closeAdd = useCallback(() => setAddPreset(null), [])

  const ctx = useMemo<OrgChartContextValue | null>(() => {
    if (!chart || !model) return null
    return {
      model,
      viewer: chart.viewer,
      regions: chart.regions,
      layout: wide ? 'tree' : 'list',
      can,
      viewerRegionId: model.all.get(chart.viewer.userId)?.region?.id ?? meRegionId,
      openBoxes,
      toggleBox: (parentId, key) => setOpenBoxes((prev) => ({ ...prev, [parentId]: prev[parentId] === key ? '' : key })),
      expanded,
      toggleExpanded: (id) => setExpanded((prev) => toggleIn(prev, id)),
      collapsed,
      toggleCollapsed: (id) => setCollapsed((prev) => toggleIn(prev, id)),
      searching,
      matches: search.matches,
      reveal: search.reveal,
      openPerson: (id) => setDrawerId(id),
      addPerson: (preset) => {
        setDrawerId(null)
        setAddPreset(preset)
      },
      revealPerson,
    }
  }, [chart, model, wide, can, meRegionId, openBoxes, expanded, collapsed, searching, search, revealPerson])

  // Bring the first match into view once its boxes have opened.
  useEffect(() => {
    if (!search.first) return
    const timer = window.setTimeout(() => {
      document
        .querySelector(`[data-person-id="${search.first}"]`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' })
    }, 260)
    return () => window.clearTimeout(timer)
  }, [search.first])

  if (isLoading) return <PageLoader label="Loading your team…" />

  if (isError || !chart || !model || !ctx) {
    return (
      <div>
        <PageHeader title="Team" />
        <EmptyState
          icon={CircleAlert}
          title="Could not load the team"
          description={extractErrorMessage(error)}
          action={
            <Button variant="secondary" onClick={() => refetch()} loading={isRefetching}>
              Try again
            </Button>
          }
        />
      </div>
    )
  }

  const viewer = chart.viewer
  const canAddAnywhere = model.visible.some((p) => addableUnder(model, viewer, p).length > 0)
  const counts = model.designations
    .map((d) => ({ designation: d, count: model.visible.filter((p) => p.designation?.id === d.id && p.isActive).length }))
    .filter((c) => c.count > 0)
  const activeTotal = model.visible.filter((p) => p.isActive).length
  const inactiveTotal = chart.people.filter((p) => !p.isActive).length
  const anythingOpen =
    Object.values(openBoxes).some(Boolean) || expanded.size > 0 || collapsed.size > 0

  return (
    <OrgChartContext.Provider value={ctx}>
      <div>
        <PageHeader
          title="Team"
          description={
            viewer.seesWholeTree
              ? 'The whole organization, by who reports to whom.'
              : 'You and everyone who reports to you, at every level.'
          }
          actions={
            canAddAnywhere && (
              <Button onClick={() => ctx.addPerson({})}>
                <UserPlus className="size-4" />
                Add person
              </Button>
            )
          }
        />

        <Card className="mb-4 p-3 sm:p-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <div className="md:w-80">
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Find someone by name, email, phone or code"
                leftIcon={<Search className="size-4" />}
                rightIcon={
                  query ? (
                    <button
                      type="button"
                      onClick={() => setQuery('')}
                      aria-label="Clear search"
                      className="text-slate-400 hover:text-slate-600"
                    >
                      <X className="size-4" />
                    </button>
                  ) : undefined
                }
              />
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <Toggle
                checked={showInactive}
                onChange={setShowInactive}
                label={`Show deactivated${inactiveTotal ? ` (${inactiveTotal})` : ''}`}
              />
              {anythingOpen && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setOpenBoxes({})
                    setExpanded(new Set())
                    setCollapsed(new Set())
                  }}
                >
                  <ChevronsDownUp className="size-3.5" />
                  Reset view
                </Button>
              )}
            </div>
            {searching && (
              <p
                className={cn(
                  'text-xs font-medium md:ml-auto',
                  search.matches.size ? 'text-amber-700' : 'text-slate-400',
                )}
              >
                {search.matches.size
                  ? `${search.matches.size} ${search.matches.size === 1 ? 'match' : 'matches'} highlighted`
                  : 'No one matches'}
              </p>
            )}
          </div>

          {counts.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3">
              <span className="mr-1 text-xs font-semibold text-slate-500">{activeTotal} active</span>
              {counts.map(({ designation, count }) => (
                <span
                  key={designation.id}
                  title={designation.name}
                  className={cn(
                    'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset',
                    toneFor(designation.level).chip,
                  )}
                >
                  {count === 1 ? shortLabel(designation) : pluralLabel(designation)}
                  <span className="font-bold tabular-nums">{count}</span>
                </span>
              ))}
            </div>
          )}
        </Card>

        {model.visible.length === 0 ? (
          <EmptyState
            icon={Network}
            title="No one here yet"
            description="Add the first person to start building the team."
            action={
              canAddAnywhere && (
                <Button onClick={() => ctx.addPerson({})}>
                  <UserPlus className="size-4" />
                  Add person
                </Button>
              )
            }
          />
        ) : (
          <Card className={cn(wide ? 'py-5' : 'p-3')}>
            <OrgTree />
          </Card>
        )}

        <PersonDrawer personId={drawerId} onClose={closeDrawer} />
        <AddPersonModal preset={addPreset} onClose={closeAdd} />
      </div>
    </OrgChartContext.Provider>
  )
}
