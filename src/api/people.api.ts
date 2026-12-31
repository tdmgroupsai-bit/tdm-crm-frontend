import { apiClient } from '@/lib/api-client'
import type { EmailDeliveryStatus as EmailDelivery } from '@/types'
import type {
  ApprovalBox,
  AssignablePerson,
  DirectoryPerson,
  ApprovalDecision,
  ApprovalRequest,
  CreatePersonPayload,
  DeactivatePersonPayload,
  Designation,
  Me,
  MovePersonPayload,
  OrgChart,
  OrgPersonForSuperAdmin,
  PersonDetail,
  RedistributionResult,
  Region,
  SegmentSummary,
  UpdatePersonPayload,
} from '@/types/access'

export const peopleApi = {
  me: () => apiClient.get<Me>('/people/me').then((r) => r.data),
  directory: () => apiClient.get<DirectoryPerson[]>('/people/directory').then((r) => r.data),
  assignable: () => apiClient.get<AssignablePerson[]>('/people/assignable').then((r) => r.data),
  designations: () => apiClient.get<Designation[]>('/people/designations').then((r) => r.data),
  orgChart: () => apiClient.get<OrgChart>('/people/org-chart').then((r) => r.data),
  get: (id: string) => apiClient.get<PersonDetail>(`/people/${id}`).then((r) => r.data),
  create: (payload: CreatePersonPayload) =>
    apiClient.post<PersonDetail & { emailDelivery?: EmailDelivery }>('/people', payload).then((r) => r.data),
  update: (id: string, payload: UpdatePersonPayload) => apiClient.patch<PersonDetail>(`/people/${id}`, payload).then((r) => r.data),
  move: (id: string, payload: MovePersonPayload) =>
    apiClient.post<PersonDetail & { leadsRedistributed: RedistributionResult }>(`/people/${id}/move`, payload).then((r) => r.data),
  deactivate: (id: string, payload: DeactivatePersonPayload) =>
    apiClient
      .post<PersonDetail & { leadsRedistributed: RedistributionResult }>(`/people/${id}/deactivate`, payload)
      .then((r) => r.data),
  reactivate: (id: string) => apiClient.post<PersonDetail>(`/people/${id}/reactivate`).then((r) => r.data),
  resendInvite: (id: string) =>
    apiClient.post<{ emailDelivery: EmailDelivery }>(`/people/${id}/resend-invite`).then((r) => r.data),
  /** Applies at once for the MD / a system admin; otherwise goes for approval. */
  requestDesignationChange: (id: string, payload: { toDesignationId: string; newManagerId?: string; reason?: string }) =>
    apiClient.post<ApprovalRequest>(`/people/${id}/designation-change`, payload).then((r) => r.data),
}

export const regionsApi = {
  list: () => apiClient.get<Region[]>('/regions').then((r) => r.data),
  create: (name: string) => apiClient.post<Region>('/regions', { name }).then((r) => r.data),
  update: (id: string, payload: { name?: string; isActive?: boolean }) =>
    apiClient.patch<Region>(`/regions/${id}`, payload).then((r) => r.data),
  createSegment: (regionId: string, name: string) =>
    apiClient.post<SegmentSummary & { regionId: string }>(`/regions/${regionId}/segments`, { name }).then((r) => r.data),
  updateSegment: (segmentId: string, payload: { name?: string; isActive?: boolean }) =>
    apiClient.patch<SegmentSummary>(`/regions/segments/${segmentId}`, payload).then((r) => r.data),
}

export const approvalsApi = {
  list: (box: ApprovalBox) => apiClient.get<ApprovalRequest[]>('/approvals', { params: { box } }).then((r) => r.data),
  inboxCount: () => apiClient.get<{ count: number }>('/approvals/inbox-count').then((r) => r.data.count),
  get: (id: string) => apiClient.get<ApprovalRequest>(`/approvals/${id}`).then((r) => r.data),
  decide: (id: string, decision: ApprovalDecision, comment?: string) =>
    apiClient.post<ApprovalRequest>(`/approvals/${id}/decide`, { decision, comment }).then((r) => r.data),
  cancel: (id: string) => apiClient.post<ApprovalRequest>(`/approvals/${id}/cancel`).then((r) => r.data),
  requestLeadTakeover: (leadId: string, reason?: string) =>
    apiClient.post<ApprovalRequest>('/approvals/lead-takeover', { leadId, reason }).then((r) => r.data),
}

export const systemAdminsApi = {
  list: (organizationId: string) =>
    apiClient.get<OrgPersonForSuperAdmin[]>(`/super-admin/organizations/${organizationId}/people`).then((r) => r.data),
  set: (organizationId: string, userId: string, isSystemAdmin: boolean) =>
    apiClient
      .patch<{ id: string; isSystemAdmin: boolean }>(`/super-admin/organizations/${organizationId}/people/${userId}/system-admin`, {
        isSystemAdmin,
      })
      .then((r) => r.data),
}
