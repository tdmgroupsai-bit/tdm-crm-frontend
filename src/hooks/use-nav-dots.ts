import { useUnseenLeadsCount } from '@/hooks/queries/use-leads'
import { useApprovalsInboxCount } from '@/hooks/queries/use-people'
import { useAccess } from '@/hooks/use-access'

/**
 * Which nav items have something new waiting — shown as a dot on the item in
 * the sidebar, mobile bottom bar and drawer: Leads while leads have come in
 * since the user last opened the Leads list, Approvals while requests wait
 * for their decision.
 */
export function useNavDots(): (to: string) => boolean {
  const { data: unseenLeads } = useUnseenLeadsCount()
  const { can, me } = useAccess()
  const { data: approvalsWaiting } = useApprovalsInboxCount(
    !!me && (can('approvals.decide') || can('users.manage') || can('leads.takeover')),
  )
  return (to) => (to === '/leads' && !!unseenLeads) || (to === '/approvals' && !!approvalsWaiting)
}
