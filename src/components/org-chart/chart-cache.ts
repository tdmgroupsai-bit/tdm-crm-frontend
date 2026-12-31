import { useMemo } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { peopleKeys } from '@/hooks/queries/use-people'
import type { OrgChart, Region, SegmentSummary } from '@/types/access'

const byName = <T extends { name: string }>(a: T, b: T) => a.name.localeCompare(b.name)

function withRegion(regions: Region[], region: Region): Region[] {
  if (regions.some((r) => r.id === region.id)) return regions
  return [...regions, { ...region, segments: region.segments ?? [] }].sort(byName)
}

function withSegment(regions: Region[], regionId: string, segment: SegmentSummary): Region[] {
  return regions.map((r) =>
    r.id !== regionId || r.segments.some((s) => s.id === segment.id)
      ? r
      : { ...r, segments: [...r.segments, { id: segment.id, name: segment.name, isActive: segment.isActive ?? true }].sort(byName) },
  )
}

/**
 * Puts a region or segment someone just created straight into the cached org
 * chart and region list, so it shows (and is selectable) before the refetch
 * the mutation hooks start.
 */
export function useChartCache() {
  const qc = useQueryClient()
  return useMemo(
    () => ({
      addRegion(region: Region) {
        qc.setQueryData<OrgChart>(peopleKeys.orgChart, (old) => (old ? { ...old, regions: withRegion(old.regions, region) } : old))
        qc.setQueryData<Region[]>(peopleKeys.regions, (old) => (old ? withRegion(old, region) : old))
      },
      addSegment(regionId: string, segment: SegmentSummary) {
        qc.setQueryData<OrgChart>(peopleKeys.orgChart, (old) =>
          old ? { ...old, regions: withSegment(old.regions, regionId, segment) } : old,
        )
        qc.setQueryData<Region[]>(peopleKeys.regions, (old) => (old ? withSegment(old, regionId, segment) : old))
      },
    }),
    [qc],
  )
}
