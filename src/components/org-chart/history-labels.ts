import { formatEnumLabel } from '@/lib/utils'
import type { PersonHistoryEntry } from '@/types/access'

export interface HistoryLookups {
  /** Person id → name, or null when the viewer can't see them. */
  personName: (id: string) => string | null
  /** Designation code → name. */
  designationName: (code: string) => string
}

export interface HistoryLabel {
  title: string
  detail?: string
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

/** A readable line for a person's audit entry. */
export function historyLabel(entry: PersonHistoryEntry, lookups: HistoryLookups): HistoryLabel {
  const meta = entry.metadata ?? {}
  const str = (key: string) => (typeof meta[key] === 'string' ? (meta[key] as string) : null)
  const num = (key: string) => (typeof meta[key] === 'number' ? (meta[key] as number) : null)
  const who = (key: string) => {
    const id = str(key)
    return id ? (lookups.personName(id) ?? 'someone outside your view') : null
  }

  switch (entry.action) {
    case 'USER_CREATED': {
      const code = str('designation')
      const manager = who('managerId')
      return {
        title: code ? `Added as ${lookups.designationName(code)}` : 'Added',
        detail: manager ? `Reporting to ${manager}` : undefined,
      }
    }
    case 'USER_UPDATED': {
      const changed = Array.isArray(meta.changed) ? (meta.changed as unknown[]).filter((c): c is string => typeof c === 'string') : []
      return { title: 'Details updated', detail: changed.length ? `Changed ${changed.join(', ')}` : undefined }
    }
    case 'DESIGNATION_CHANGED': {
      const from = str('from')
      const to = str('to')
      const fromManager = str('fromManagerId')
      const toManager = str('toManagerId')
      const managerMoved = toManager && toManager !== fromManager ? who('toManagerId') : null
      return {
        title: to
          ? `Designation changed${from ? ` from ${lookups.designationName(from)}` : ''} to ${lookups.designationName(to)}`
          : 'Designation changed',
        detail: [managerMoved ? `Now reports to ${managerMoved}` : null, str('approvalRequestId') ? 'Approved request' : null]
          .filter(Boolean)
          .join(' · ') || undefined,
      }
    }
    case 'MANAGER_CHANGED': {
      const from = who('fromManagerId')
      const to = who('toManagerId')
      return {
        title: to ? `Now reports to ${to}` : 'Reporting manager changed',
        detail: from ? `Previously ${from}` : undefined,
      }
    }
    case 'TEAM_MOVED': {
      const to = who('toManagerId')
      const from = who('fromManagerId')
      const moved = num('leadsRedistributed') ?? 0
      const leads =
        str('leadsMode') === 'REDISTRIBUTE_IN_OLD_TEAM'
          ? `${plural(moved, 'open lead')} shared across the old team`
          : 'Their open leads moved with them'
      return {
        title: to ? `Moved to ${to}'s team` : 'Moved to another team',
        detail: [from ? `From ${from}'s team` : null, leads].filter(Boolean).join(' · '),
      }
    }
    case 'DEACTIVATED_WITH_REASSIGNMENT': {
      const moved = num('leadsRedistributed') ?? 0
      const reportsMoved = num('reportsMoved') ?? 0
      const newManager = who('reportsMovedTo')
      const receivers = Array.isArray(meta.perReceiver)
        ? (meta.perReceiver as { name?: unknown }[]).map((r) => (typeof r.name === 'string' ? r.name : null)).filter(Boolean)
        : []
      const leads = moved
        ? `${plural(moved, 'open lead')} reassigned${receivers.length === 1 ? ` to ${receivers[0]}` : receivers.length > 1 ? ` across ${receivers.length} people` : ''}`
        : 'No open leads to reassign'
      return {
        title: 'Deactivated',
        detail: [leads, reportsMoved && newManager ? `${plural(reportsMoved, 'report')} now report to ${newManager}` : null]
          .filter(Boolean)
          .join(' · '),
      }
    }
    case 'SYSTEM_ADMIN_GRANTED':
      return { title: 'Made a system admin' }
    case 'SYSTEM_ADMIN_REVOKED':
      return { title: 'System admin access removed' }
    case 'ADMIN_REACTIVATED':
      return { title: 'Reactivated' }
    case 'ADMIN_CREATED':
      return { title: 'Account created' }
    case 'ADMIN_DELETED':
      return { title: 'Deleted' }
    case 'ADMIN_DEACTIVATED':
      return { title: 'Deactivated' }
    case 'PASSWORD_RESET':
      return { title: 'Password reset' }
    default:
      return { title: formatEnumLabel(entry.action) }
  }
}
