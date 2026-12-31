// Types for the designation hierarchy (backend: src/modules/people, see the
// backend's docs/designations-and-access-plan.md).

/** Capability keys a designation grants. Scope = own team (subtree), or the whole org with `scope.org`. */
export type Permission =
  | 'scope.org'
  | 'leads.reassign'
  | 'leads.takeover'
  | 'leads.import'
  | 'leads.export'
  | 'leads.delete'
  | 'users.manage'
  | 'users.move'
  | 'approvals.decide'
  | 'regions.manage'
  | 'segments.manage'
  | 'targets.set'
  | 'reports.view'
  | 'team.view'
  | 'projects.manage'
  | 'settings.manage'

export type DesignationCode = 'MD' | 'DIRECTOR' | 'RSH' | 'SSH' | 'SRM' | 'RM' | 'SSE' | 'SE' | (string & {})
export type DesignationTerritory = 'NONE' | 'REGION' | 'SEGMENT'

export interface Designation {
  id: string
  code: DesignationCode
  name: string
  /** 1 = most senior. Someone's manager always has a lower level than them. */
  level: number
  territory: DesignationTerritory
  receivesLeads: boolean
}

export interface SegmentSummary {
  id: string
  name: string
  isActive?: boolean
}

export interface Region {
  id: string
  name: string
  isActive: boolean
  segments: SegmentSummary[]
}

/** What the signed-in person is and may do. */
export interface Viewer {
  userId: string
  designationCode: DesignationCode | null
  designationName: string | null
  level: number | null
  isSystemAdmin: boolean
  /** Acts on the whole organization (MD, system admin). */
  orgWide: boolean
  permissions: Permission[]
  /** MD and Directors see the whole org chart; others their own branch. */
  seesWholeTree: boolean
}

export interface CoveringFor {
  designationCode: DesignationCode
  designationName: string
  /** People reporting straight to the viewer because that level is missing. */
  reportNames: string[]
}

export interface PersonBase {
  id: string
  firstName: string
  lastName: string
  fullName: string
  email: string
  phone: string | null
  employeeCode: string | null
  photoUrl: string | null
  isActive: boolean
  isVerified: boolean
  isSystemAdmin: boolean
  managerId: string | null
  dateOfJoining: string | null
  createdAt: string
  designation: Designation | null
  region: { id: string; name: string } | null
  segment: { id: string; name: string } | null
  addedBy: { id: string; name: string; designationName: string | null } | null
}

export interface PersonActions {
  /** May add someone reporting to this person. */
  canAddUnder: boolean
  canEdit: boolean
  canMove: boolean
  canChangeDesignation: boolean
}

export interface Me extends PersonBase, Viewer {
  coveringFor: CoveringFor[]
}

export interface OrgChartPerson extends PersonBase, PersonActions {
  openLeads: number
}

export interface OrgChart {
  viewer: Viewer
  designations: Designation[]
  regions: Region[]
  /** Flat; build the tree from managerId (null = a root of what the viewer can see). */
  people: OrgChartPerson[]
}

export interface PersonHistoryEntry {
  id: string
  action: string
  reason: string | null
  metadata: Record<string, unknown> | null
  createdAt: string
  performedBy: { id: string; name: string }
}

export interface PersonDetail extends PersonBase, PersonActions {
  openLeads: number
  projects: { id: string; name: string }[]
  /** Nearest first. */
  seniors: { id: string; name: string; designationName: string | null; isActive: boolean }[]
  directReports: { id: string; name: string; designationName: string | null; isActive: boolean }[]
  history: PersonHistoryEntry[]
}

export interface CreatePersonPayload {
  email: string
  password: string
  firstName: string
  lastName: string
  phone: string
  employeeCode?: string
  designationId: string
  managerId?: string
  regionId?: string | null
  segmentId?: string | null
  dateOfJoining?: string
  projectIds?: string[]
}

export type UpdatePersonPayload = Partial<
  Pick<CreatePersonPayload, 'firstName' | 'lastName' | 'phone' | 'projectIds'> & {
    employeeCode: string | null
    dateOfJoining: string | null
    regionId: string | null
    segmentId: string | null
  }
>

export type MoveLeadsMode = 'MOVE_WITH_PERSON' | 'REDISTRIBUTE_IN_OLD_TEAM'
export interface MovePersonPayload {
  newManagerId: string
  leadsMode: MoveLeadsMode
  reason?: string
}

export type DeactivateLeadsMode = 'ASSIGN_TO' | 'ROUND_ROBIN_TEAM'
export interface DeactivatePersonPayload {
  leadsMode: DeactivateLeadsMode
  assignToUserId?: string
  newManagerForReportsId?: string
  reason?: string
}

export interface RedistributionResult {
  moved: number
  perReceiver: { userId: string; name: string; count: number }[]
}

// --- Approvals ---------------------------------------------------------------

export type ApprovalType = 'DESIGNATION_CHANGE' | 'LEAD_TAKEOVER'
export type ApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED'
export type ApprovalDecision = 'APPROVED' | 'REJECTED'

export interface ApprovalStep {
  stepNo: number
  approver: { id: string; name: string; designationName: string | null } | null
  approverDesignations: DesignationCode[]
  /** Set when the designation that should decide is missing in the chain. */
  routedBecauseMissing: DesignationCode | null
  decision: ApprovalDecision | null
  decidedById: string | null
  comment: string | null
  decidedAt: string | null
}

export interface PerformanceSnapshot {
  generatedAt: string
  last90Days: { leadsAssigned: number; conversions: number; bookingValue: number; lost: number; conversionRate: number | null }
  openLeadsNow: number
  attendanceLast30Days: { present: number; halfDay: number; onSiteVisit: number; onLeave: number; absent: number }
}

export interface ApprovalRequest {
  id: string
  type: ApprovalType
  status: ApprovalStatus
  reason: string | null
  createdAt: string
  decidedAt: string | null
  currentStep: number
  summary: string
  requestedBy: { id: string; name: string; designationName: string | null }
  subject: { id: string; name: string; designationName: string | null } | null
  toDesignation: { id: string; code: DesignationCode; name: string; level: number } | null
  lead: { id: string; leadNumber: number; fullName: string; status: string } | null
  payload: Record<string, unknown> | null
  reportSnapshot: PerformanceSnapshot | null
  steps: ApprovalStep[]
  canDecide: boolean
  canCancel: boolean
}

export type ApprovalBox = 'inbox' | 'mine' | 'all'

// --- Super Admin: system admins -------------------------------------------------

export interface OrgPersonForSuperAdmin {
  id: string
  firstName: string
  lastName: string
  email: string
  isActive: boolean
  isSystemAdmin: boolean
  designation: { code: DesignationCode; name: string; level: number } | null
}

/** GET /people/directory — everyone active in the org (for picking a collaborator). */
export interface DirectoryPerson {
  id: string
  fullName: string
  designation: { code: DesignationCode; name: string; level: number } | null
  regionName: string | null
  segmentName: string | null
}

/** GET /people/assignable — the caller and their team (whole org for MD / system admin). */
export interface AssignablePerson {
  id: string
  fullName: string
  managerId: string | null
  designation: { code: DesignationCode; name: string; level: number } | null
  receivesLeads: boolean
  isSelf: boolean
}

/** A person helping on a lead outside its owner's team (no conversion credit). */
export interface LeadCollaborator {
  userId: string
  name: string
  designationName: string | null
  note: string | null
  addedBy: { id: string; name: string }
  createdAt: string
}
