import type { ReactNode } from 'react'
import { Layers, MapPin, ShieldCheck, Target, UserX, Users } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Designation, PersonBase } from '@/types/access'
import { toneFor } from './tree-model'

export function Chip({ children, className, title }: { children: ReactNode; className?: string; title?: string }) {
  return (
    <span
      title={title}
      className={cn(
        'inline-flex max-w-full items-center gap-1 truncate rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset',
        className,
      )}
    >
      {children}
    </span>
  )
}

export function DesignationChip({ designation, className }: { designation: Designation | null; className?: string }) {
  return (
    <Chip className={cn(toneFor(designation?.level).chip, className)} title={designation?.name}>
      {designation?.name ?? 'No designation'}
    </Chip>
  )
}

/** Region / segment chips, then status badges. */
export function PersonMetaChips({
  person,
  openLeads,
  teamSize,
  compact = false,
}: {
  person: PersonBase
  openLeads?: number
  teamSize?: number
  compact?: boolean
}) {
  const showLeads = openLeads !== undefined && (openLeads > 0 || !!person.designation?.receivesLeads)
  return (
    <>
      {person.region && (
        <Chip className="bg-sky-50 text-sky-700 ring-sky-600/20" title={`Region: ${person.region.name}`}>
          <MapPin className="size-3 shrink-0" />
          <span className="truncate">{person.region.name}</span>
        </Chip>
      )}
      {person.segment && (
        <Chip className="bg-amber-50 text-amber-700 ring-amber-600/20" title={`Segment: ${person.segment.name}`}>
          <Layers className="size-3 shrink-0" />
          <span className="truncate">{person.segment.name}</span>
        </Chip>
      )}
      {showLeads && (
        <Chip className="bg-slate-100 text-slate-600 ring-slate-500/10" title="Open leads assigned to them">
          <Target className="size-3 shrink-0" />
          {openLeads} open
        </Chip>
      )}
      {!compact && teamSize !== undefined && teamSize > 0 && (
        <Chip className="bg-slate-100 text-slate-600 ring-slate-500/10" title="People under them, at any level">
          <Users className="size-3 shrink-0" />
          {teamSize} in team
        </Chip>
      )}
      <StatusChips person={person} />
    </>
  )
}

export function StatusChips({ person }: { person: Pick<PersonBase, 'isActive' | 'isVerified' | 'isSystemAdmin'> }) {
  return (
    <>
      {!person.isActive && (
        <Chip className="bg-slate-100 text-slate-500 ring-slate-500/20">
          <UserX className="size-3 shrink-0" />
          Inactive
        </Chip>
      )}
      {person.isActive && !person.isVerified && (
        <Chip className="bg-amber-50 text-amber-700 ring-amber-600/20" title="They have not verified their account yet">
          Invite pending
        </Chip>
      )}
      {person.isSystemAdmin && (
        <Chip className="bg-brand-50 text-brand-700 ring-brand-600/20">
          <ShieldCheck className="size-3 shrink-0" />
          System admin
        </Chip>
      )}
    </>
  )
}
