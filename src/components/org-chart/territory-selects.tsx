import { useState } from 'react'
import { Select } from '@/components/ui/select'
import { useCreateRegion, useCreateSegment } from '@/hooks/queries/use-people'
import type { Region, SegmentSummary } from '@/types/access'
import { useChartCache } from './chart-cache'
import { InlineNameForm } from './inline-name-form'

const ADD_NEW = '__add_new__'

/**
 * Region dropdown with "+ Add new region" (for those allowed to create
 * regions). A region created here is selected straight away.
 */
export function RegionSelect({
  regions,
  value,
  onChange,
  canCreate,
  placeholder = 'No region',
}: {
  regions: Region[]
  value: string
  onChange: (regionId: string) => void
  canCreate: boolean
  placeholder?: string
}) {
  const [adding, setAdding] = useState(false)
  const [created, setCreated] = useState<Region[]>([])
  const createRegion = useCreateRegion()
  const cache = useChartCache()

  const options = [...regions.filter((r) => r.isActive || r.id === value)]
  for (const r of created) if (!options.some((o) => o.id === r.id)) options.push(r)

  if (adding) {
    return (
      <InlineNameForm
        placeholder="New region name"
        loading={createRegion.isPending}
        onCancel={() => setAdding(false)}
        onSubmit={(name) =>
          createRegion.mutate(name, {
            onSuccess: (region) => {
              cache.addRegion(region)
              setCreated((list) => [...list, { ...region, segments: region.segments ?? [] }])
              onChange(region.id)
              setAdding(false)
            },
          })
        }
      />
    )
  }

  return (
    <Select value={value} onChange={(e) => (e.target.value === ADD_NEW ? setAdding(true) : onChange(e.target.value))}>
      <option value="">{placeholder}</option>
      {options.map((r) => (
        <option key={r.id} value={r.id}>
          {r.name}
        </option>
      ))}
      {canCreate && <option value={ADD_NEW}>+ Add new region…</option>}
    </Select>
  )
}

/**
 * Segment dropdown. With `regionId` it lists that region's segments;
 * without, every region's segments grouped by region. "+ Add new segment"
 * creates one inline (asking for the region when it isn't fixed) and selects it.
 */
export function SegmentSelect({
  regions,
  regionId,
  value,
  onChange,
  canCreateIn,
  placeholder = 'No segment',
}: {
  regions: Region[]
  regionId: string | null
  value: string
  onChange: (segmentId: string) => void
  /** May the viewer add a segment to this region? */
  canCreateIn: (regionId: string) => boolean
  placeholder?: string
}) {
  const [adding, setAdding] = useState(false)
  const [targetRegion, setTargetRegion] = useState('')
  const [created, setCreated] = useState<{ regionId: string; segment: SegmentSummary }[]>([])
  const createSegment = useCreateSegment()
  const cache = useChartCache()

  const activeRegions = regions.filter((r) => r.isActive)
  const shownRegions = regionId ? regions.filter((r) => r.id === regionId) : activeRegions
  const segmentsOf = (region: Region) => {
    const list = region.segments.filter((s) => s.isActive !== false || s.id === value)
    for (const c of created) if (c.regionId === region.id && !list.some((s) => s.id === c.segment.id)) list.push(c.segment)
    return list
  }
  const creatableRegions = (regionId ? shownRegions : activeRegions).filter((r) => canCreateIn(r.id))
  const canCreate = creatableRegions.length > 0

  if (adding) {
    const fixed = regionId ?? (creatableRegions.length === 1 ? creatableRegions[0].id : null)
    const chosenRegion = fixed ?? targetRegion
    return (
      <InlineNameForm
        placeholder="New segment name"
        loading={createSegment.isPending}
        disabled={!chosenRegion}
        onCancel={() => setAdding(false)}
        before={
          !fixed && (
            <Select value={targetRegion} onChange={(e) => setTargetRegion(e.target.value)}>
              <option value="">Choose the region for the new segment</option>
              {creatableRegions.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </Select>
          )
        }
        onSubmit={(name) => {
          if (!chosenRegion) return
          createSegment.mutate(
            { regionId: chosenRegion, name },
            {
              onSuccess: (segment) => {
                const summary = { id: segment.id, name: segment.name, isActive: true }
                cache.addSegment(chosenRegion, summary)
                setCreated((list) => [...list, { regionId: chosenRegion, segment: summary }])
                onChange(segment.id)
                setAdding(false)
              },
            },
          )
        }}
      />
    )
  }

  const hasAny = shownRegions.some((r) => segmentsOf(r).length > 0)

  return (
    <Select value={value} onChange={(e) => (e.target.value === ADD_NEW ? setAdding(true) : onChange(e.target.value))}>
      <option value="">{hasAny ? placeholder : regionId ? 'This region has no segments yet' : 'No segments yet'}</option>
      {regionId
        ? shownRegions.flatMap((r) =>
            segmentsOf(r).map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            )),
          )
        : shownRegions
            .filter((r) => segmentsOf(r).length > 0)
            .map((r) => (
              <optgroup key={r.id} label={r.name}>
                {segmentsOf(r).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </optgroup>
            ))}
      {canCreate && <option value={ADD_NEW}>+ Add new segment…</option>}
    </Select>
  )
}
