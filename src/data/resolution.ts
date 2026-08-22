import { assignments, dataIssues, organisationEvents, roles } from './demoData'
import type { CsvEventRecord, ReviewAuditNote, ReviewIssue, ReviewStatus } from './csvImport'
import type { EventValue, ISODate } from './types'

export type ResolutionDraft = {
  confirmedDate?: '2025-03-01' | '2025-03-15'
  endDate?: string
  canonicalDepartment?: 'Mobility Intelligence' | 'Mobility Intel'
  inferredDecision?: 'CONFIRM' | 'REJECT'
  note: string
}

export type ResolutionResult = {
  status: ReviewStatus
  records: CsvEventRecord[]
  auditNote: ReviewAuditNote
  message: string
}

const RESOLVED_BY = 'Demo HR Reviewer'
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

function requireNote(note: string, field = 'resolution note') {
  if (!note.trim()) throw new Error(`A ${field} is required.`)
}

function validDate(value: string): value is ISODate {
  if (!DATE_PATTERN.test(value)) return false
  const parsed = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
}

function closeSeededDataIssue(type: string) {
  const matchingTypes: Record<string, string[]> = {
    CONFLICTING_MANAGER_RECORDS: ['CONFLICTING_EVENT_DATE'],
    MISSING_ASSIGNMENT_END_DATE: ['MISSING_END_DATE'],
    LOW_CONFIDENCE_EVENT: ['LOW_CONFIDENCE_EVENT'],
  }
  for (const issue of dataIssues) {
    if ((matchingTypes[type] ?? []).includes(issue.type)) issue.status = 'RESOLVED'
  }
}

function replaceDepartmentValue(value: EventValue | undefined, from: string, to: string): EventValue | undefined {
  if (value === from) return to
  if (!value || typeof value !== 'object' || Array.isArray(value)) return value
  return Object.fromEntries(Object.entries(value).map(([key, item]) => {
    if (Array.isArray(item)) return [key, item.map((entry) => entry === from ? to : entry)]
    return [key, item === from ? to : item]
  }))
}

export function applyIssueResolution(issue: ReviewIssue, draft: ResolutionDraft, importedRecords: CsvEventRecord[]): ResolutionResult {
  const changes: string[] = []
  let status: ReviewStatus = 'RESOLVED'
  let message = 'Resolution applied. The affected views have been refreshed.'
  let records = importedRecords.map((record) => ({ ...record }))

  if (issue.issueType === 'CONFLICTING_MANAGER_RECORDS') {
    requireNote(draft.note)
    const confirmedDate = draft.confirmedDate ?? '2025-03-15'
    const candidates = organisationEvents.filter((event) => event.id === 'event-011' || event.id === 'event-012')
    const confirmed = candidates.find((event) => event.effectiveDate === confirmedDate)
    const rejected = candidates.find((event) => event.effectiveDate !== confirmedDate)
    if (!confirmed || !rejected) throw new Error('The conflicting manager records could not be found.')
    confirmed.recordStatus = 'ACTIVE'
    confirmed.notes = `${confirmed.notes} Resolution: ${draft.note.trim()}`
    rejected.recordStatus = 'SUPERSEDED'
    rejected.notes = `${rejected.notes} Superseded by ${confirmed.id}: ${draft.note.trim()}`
    const reportingEvent = organisationEvents.find((event) => event.id === 'event-013')
    if (reportingEvent) reportingEvent.effectiveDate = confirmedDate
    const farahAssignment = assignments.find((assignment) => assignment.id === 'assignment-aina-mobility-farah')
    if (farahAssignment) farahAssignment.startDate = confirmedDate
    changes.push(`Confirmed Aina’s manager-change date as ${confirmedDate}.`, `Marked ${rejected.id} as superseded.`)
    closeSeededDataIssue(issue.issueType)
  } else if (issue.issueType === 'MISSING_ASSIGNMENT_END_DATE') {
    const endDate = draft.endDate ?? '2025-03-14'
    if (!validDate(endDate)) throw new Error('Enter a valid assignment end date.')
    const assignment = assignments.find((item) => item.id === 'assignment-aina-mobility-amir')
    const nextAssignment = assignments.find((item) => item.id === 'assignment-aina-mobility-farah')
    if (!assignment || !nextAssignment) throw new Error('The affected assignments could not be found.')
    if (endDate < assignment.startDate) throw new Error('The end date cannot be before the assignment start date.')
    if (endDate >= nextAssignment.startDate) throw new Error(`The end date must be before the next assignment starts on ${nextAssignment.startDate}.`)
    assignment.endDate = endDate
    changes.push(`Set assignment-aina-mobility-amir end date to ${endDate}.`)
    closeSeededDataIssue(issue.issueType)
  } else if (issue.issueType === 'ROLE_WITHOUT_OCCUPANT') {
    status = 'ACKNOWLEDGED'
    const vacancy = roles.find((role) => role.id === 'role-ev-charging-platform-lead')
    if (!vacancy) throw new Error('The vacancy record could not be found.')
    changes.push(`Confirmed ${vacancy.title} as an approved open vacancy; no occupant was added.`)
    message = 'Vacancy acknowledged. The role remains open on the organisation map.'
  } else if (issue.issueType === 'INCONSISTENT_DEPARTMENT') {
    const canonical = draft.canonicalDepartment ?? 'Mobility Intelligence'
    const alternate = canonical === 'Mobility Intelligence' ? 'Mobility Intel' : 'Mobility Intelligence'
    roles.forEach((role) => {
      if (role.department === alternate) role.department = canonical
    })
    organisationEvents.forEach((event) => {
      event.previousValue = replaceDepartmentValue(event.previousValue, alternate, canonical)
      event.newValue = replaceDepartmentValue(event.newValue, alternate, canonical)
    })
    records = records.map((record) => record.department === alternate ? { ...record, department: canonical } : record)
    changes.push(`Standardised matching department records from “${alternate}” to “${canonical}”.`)
  } else if (issue.issueType === 'LOW_CONFIDENCE_EVENT') {
    const inferred = organisationEvents.find((event) => event.id === 'event-019')
    const kavithaAssignment = assignments.find((assignment) => assignment.id === 'assignment-kavitha-ev-pm')
    if (!inferred) throw new Error('The inferred event could not be found.')
    if ((draft.inferredDecision ?? 'CONFIRM') === 'CONFIRM') {
      requireNote(draft.note, 'evidence source')
      inferred.confidence = 1
      inferred.source = draft.note.trim()
      inferred.recordStatus = 'ACTIVE'
      inferred.notes = `${inferred.notes} Confirmed using ${draft.note.trim()}.`
      if (kavithaAssignment) kavithaAssignment.managerPersonId = 'person-amir-hakim'
      changes.push('Confirmed event-019 and raised confidence to HIGH.', `Set evidence source to “${draft.note.trim()}”.`)
    } else {
      inferred.recordStatus = 'REJECTED'
      inferred.notes = `${inferred.notes} Rejected during review${draft.note.trim() ? `: ${draft.note.trim()}` : '.'}`
      if (kavithaAssignment) kavithaAssignment.managerPersonId = 'person-farah-lee'
      changes.push('Rejected event-019 and excluded it from reconstructed history.')
    }
    closeSeededDataIssue(issue.issueType)
  } else {
    requireNote(draft.note)
    changes.push(`Closed ${issue.sourceRecord} with a documented reviewer decision.`)
  }

  const auditNote: ReviewAuditNote = {
    resolvedBy: RESOLVED_BY,
    resolvedAt: new Date().toISOString(),
    note: draft.note.trim() || (issue.issueType === 'ROLE_WITHOUT_OCCUPANT' ? 'Confirmed as an approved open vacancy.' : 'Resolution applied through Data Review.'),
    changes,
  }

  return { status, records, auditNote, message }
}
