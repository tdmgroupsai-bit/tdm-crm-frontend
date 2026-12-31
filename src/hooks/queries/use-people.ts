import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { approvalsApi, peopleApi, regionsApi, systemAdminsApi } from '@/api/people.api'
import { extractErrorMessage } from '@/lib/api-client'
import { toastWithEmailDelivery } from '@/lib/email-delivery'
import { REFRESH_INTERVAL_MS } from '@/lib/constants'
import type {
  ApprovalBox,
  ApprovalDecision,
  CreatePersonPayload,
  DeactivatePersonPayload,
  MovePersonPayload,
  UpdatePersonPayload,
} from '@/types/access'

export const peopleKeys = {
  all: ['people'] as const,
  orgChart: ['people', 'org-chart'] as const,
  designations: ['people', 'designations'] as const,
  detail: (id: string) => ['people', 'detail', id] as const,
  regions: ['regions'] as const,
  approvals: (box: ApprovalBox) => ['approvals', box] as const,
  approval: (id: string) => ['approvals', 'detail', id] as const,
  approvalsCount: ['approvals', 'inbox-count'] as const,
  systemAdmins: (orgId: string) => ['super-admin', 'org-people', orgId] as const,
}

/** After any people change: the chart, details, my own access (team changed) and approvals. */
function invalidatePeople(qc: ReturnType<typeof useQueryClient>) {
  qc.invalidateQueries({ queryKey: peopleKeys.all })
  qc.invalidateQueries({ queryKey: ['approvals'] })
  qc.invalidateQueries({ queryKey: ['users'] })
  qc.invalidateQueries({ queryKey: ['team-members'] })
}

const onError = (title: string) => (error: unknown) => toast.error(title, { description: extractErrorMessage(error) })

export function useOrgChart(enabled = true) {
  return useQuery({ queryKey: peopleKeys.orgChart, queryFn: peopleApi.orgChart, enabled, refetchInterval: REFRESH_INTERVAL_MS })
}

export function usePeopleDirectory(enabled = true) {
  return useQuery({ queryKey: ['people', 'directory'], queryFn: peopleApi.directory, enabled, staleTime: 60_000 })
}

/** Who I may hand leads to: myself and my team. */
export function useAssignablePeople(enabled = true) {
  return useQuery({ queryKey: ['people', 'assignable'], queryFn: peopleApi.assignable, enabled, staleTime: 30_000 })
}

export function useDesignations() {
  return useQuery({ queryKey: peopleKeys.designations, queryFn: peopleApi.designations, staleTime: 5 * 60_000 })
}

export function usePerson(id: string | undefined) {
  return useQuery({ queryKey: peopleKeys.detail(id ?? ''), queryFn: () => peopleApi.get(id!), enabled: !!id })
}

export function useCreatePerson() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreatePersonPayload) => peopleApi.create(payload),
    onSuccess: (data) => {
      toastWithEmailDelivery(data, `${data.fullName} added`)
      invalidatePeople(qc)
    },
    onError: onError('Could not add this person'),
  })
}

export function useUpdatePerson(id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: UpdatePersonPayload) => peopleApi.update(id, payload),
    onSuccess: () => {
      toast.success('Saved')
      invalidatePeople(qc)
    },
    onError: onError('Could not save'),
  })
}

export function useMovePerson(id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: MovePersonPayload) => peopleApi.move(id, payload),
    onSuccess: (data) => {
      toast.success(`${data.fullName} moved`, {
        description: data.leadsRedistributed.moved
          ? `${data.leadsRedistributed.moved} open lead(s) shared across the old team`
          : undefined,
      })
      invalidatePeople(qc)
      qc.invalidateQueries({ queryKey: ['leads'] })
    },
    onError: onError('Could not move this person'),
  })
}

export function useDeactivatePerson(id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: DeactivatePersonPayload) => peopleApi.deactivate(id, payload),
    onSuccess: (data) => {
      toast.success(`${data.fullName} deactivated`, {
        description: `${data.leadsRedistributed.moved} open lead(s) reassigned`,
      })
      invalidatePeople(qc)
      qc.invalidateQueries({ queryKey: ['leads'] })
    },
    onError: onError('Could not deactivate this person'),
  })
}

export function useReactivatePerson(id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () => peopleApi.reactivate(id),
    onSuccess: (data) => {
      toast.success(`${data.fullName} reactivated`)
      invalidatePeople(qc)
    },
    onError: onError('Could not reactivate this person'),
  })
}

export function useResendInvite(id: string) {
  return useMutation({
    mutationFn: () => peopleApi.resendInvite(id),
    onSuccess: (data) => toastWithEmailDelivery(data, 'Invite sent again'),
    onError: onError('Could not resend the invite'),
  })
}

export function useRequestDesignationChange(id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: { toDesignationId: string; newManagerId?: string; reason?: string }) =>
      peopleApi.requestDesignationChange(id, payload),
    onSuccess: (data) => {
      if (data.status === 'APPROVED') toast.success('Designation changed')
      else toast.success('Sent for approval', { description: data.steps.find((s) => s.stepNo === data.currentStep)?.approver?.name })
      invalidatePeople(qc)
    },
    onError: onError('Could not change the designation'),
  })
}

// --- Regions & segments --------------------------------------------------------

export function useRegions() {
  return useQuery({ queryKey: peopleKeys.regions, queryFn: regionsApi.list })
}

export function useCreateRegion() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (name: string) => regionsApi.create(name),
    onSuccess: (region) => {
      toast.success(`Region "${region.name}" created`)
      qc.invalidateQueries({ queryKey: peopleKeys.regions })
      qc.invalidateQueries({ queryKey: peopleKeys.orgChart })
    },
    onError: onError('Could not create the region'),
  })
}

export function useCreateSegment() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ regionId, name }: { regionId: string; name: string }) => regionsApi.createSegment(regionId, name),
    onSuccess: (segment) => {
      toast.success(`Segment "${segment.name}" created`)
      qc.invalidateQueries({ queryKey: peopleKeys.regions })
      qc.invalidateQueries({ queryKey: peopleKeys.orgChart })
    },
    onError: onError('Could not create the segment'),
  })
}

// --- Approvals -------------------------------------------------------------------

export function useApprovals(box: ApprovalBox) {
  return useQuery({ queryKey: peopleKeys.approvals(box), queryFn: () => approvalsApi.list(box), refetchInterval: REFRESH_INTERVAL_MS })
}

export function useApprovalsInboxCount(enabled = true) {
  return useQuery({ queryKey: peopleKeys.approvalsCount, queryFn: approvalsApi.inboxCount, enabled, refetchInterval: REFRESH_INTERVAL_MS })
}

export function useDecideApproval() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, decision, comment }: { id: string; decision: ApprovalDecision; comment?: string }) =>
      approvalsApi.decide(id, decision, comment),
    onSuccess: (data) => {
      toast.success(data.status === 'PENDING' ? 'Approved — sent on for the next approval' : `Request ${data.status.toLowerCase()}`)
      invalidatePeople(qc)
      qc.invalidateQueries({ queryKey: ['leads'] })
    },
    onError: onError('Could not record the decision'),
  })
}

export function useCancelApproval() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => approvalsApi.cancel(id),
    onSuccess: () => {
      toast.success('Request withdrawn')
      qc.invalidateQueries({ queryKey: ['approvals'] })
    },
    onError: onError('Could not withdraw the request'),
  })
}

export function useRequestLeadTakeover() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ leadId, reason }: { leadId: string; reason?: string }) => approvalsApi.requestLeadTakeover(leadId, reason),
    onSuccess: (data) => {
      toast.success('Takeover requested', { description: `Waiting for ${data.steps[0]?.approver?.name ?? 'approval'}` })
      qc.invalidateQueries({ queryKey: ['approvals'] })
    },
    onError: onError('Could not request the takeover'),
  })
}

// --- Super Admin: system admins ------------------------------------------------------

export function useOrgPeopleForSuperAdmin(organizationId: string | undefined) {
  return useQuery({
    queryKey: peopleKeys.systemAdmins(organizationId ?? ''),
    queryFn: () => systemAdminsApi.list(organizationId!),
    enabled: !!organizationId,
  })
}

export function useSetSystemAdmin(organizationId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ userId, isSystemAdmin }: { userId: string; isSystemAdmin: boolean }) =>
      systemAdminsApi.set(organizationId, userId, isSystemAdmin),
    onSuccess: (data) => {
      toast.success(data.isSystemAdmin ? 'System admin added' : 'System admin removed')
      qc.invalidateQueries({ queryKey: peopleKeys.systemAdmins(organizationId) })
    },
    onError: onError('Could not change system admin'),
  })
}
