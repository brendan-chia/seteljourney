export type ISODate = `${number}-${number}-${number}`

export type PersonStatus = 'ACTIVE' | 'EXITED'

export type Person = {
  id: string
  name: string
  initials: string
  email: string
  joinDate: ISODate
  status: PersonStatus
}

export type Role = {
  id: string
  title: string
  department: string
  parentRoleId: string | null
  createdAt: ISODate
  closedAt: ISODate | null
  headcount: number
}

export type AssignmentSource =
  | 'HRIS_EXPORT'
  | 'PAYROLL_ROSTER'
  | 'ORG_CHART'
  | 'MANAGER_CONFIRMATION'
  | 'INFERRED'

export type Assignment = {
  id: string
  personId: string
  roleId: string
  startDate: ISODate
  endDate: ISODate | null
  managerPersonId: string | null
  source: AssignmentSource
  confidence: number
}

export const organisationEventTypes = [
  'ROLE_CREATED',
  'ROLE_RENAMED',
  'ROLE_SPLIT',
  'ROLE_MERGED',
  'REPORTING_LINE_CHANGED',
  'HEADCOUNT_CHANGED',
  'PERSON_JOINED',
  'PERSON_PROMOTED',
  'PERSON_TRANSFERRED',
  'MANAGER_CHANGED',
  'PERSON_EXITED',
] as const

export type OrganisationEventType = (typeof organisationEventTypes)[number]

export type EventValue = string | number | boolean | null | Record<string, unknown>

export type OrganisationEvent = {
  id: string
  effectiveDate: ISODate
  eventType: OrganisationEventType
  personId?: string
  roleId?: string
  previousValue?: EventValue
  newValue?: EventValue
  source: string
  confidence: number
  notes: string
  recordStatus?: 'ACTIVE' | 'SUPERSEDED' | 'REJECTED'
  sourceType?: 'AI_ASSISTED_DOCUMENT_EXTRACTION'
  sourceDocumentName?: string
  sourceDocumentHash?: string
  evidencePassage?: string
  modelName?: string
  reviewerName?: string
  approvedAt?: string
  auditId?: string
}

export type IssueSeverity = 'HIGH' | 'MEDIUM' | 'LOW'
export type IssueStatus = 'OPEN' | 'RESOLVED' | 'ACCEPTED'

export type DataIssue = {
  id: string
  severity: IssueSeverity
  type: string
  recordReference: string
  message: string
  suggestedAction: string
  status: IssueStatus
}

export type RoleAtDate = Role & {
  titleAtDate: string
  assignments: Assignment[]
  occupantIds: string[]
  vacancyCount: number
}

export type OrganisationSnapshot = {
  date: ISODate
  roles: RoleAtDate[]
  people: Person[]
  assignments: Assignment[]
  vacancies: Array<{ roleId: string; title: string; count: number }>
}

export type OrganisationComparison = {
  dateA: ISODate
  dateB: ISODate
  addedRoleIds: string[]
  removedRoleIds: string[]
  joinedPersonIds: string[]
  departedPersonIds: string[]
  changedPersonIds: string[]
  headcountDelta: number
  events: OrganisationEvent[]
}
