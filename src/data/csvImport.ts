import Papa from 'papaparse'
import { assignments, people, roles } from './demoData'
import { organisationEventTypes } from './types'

export const CSV_COLUMNS = [
  'event_id',
  'effective_date',
  'event_type',
  'person_id',
  'person_name',
  'role_id',
  'role_title',
  'department',
  'manager_person_id',
  'manager_name',
  'headcount',
  'source',
  'confidence',
  'notes',
] as const

export type CsvColumn = (typeof CSV_COLUMNS)[number]
export type CsvEventRecord = Record<CsvColumn, string>
export type ReviewSeverity = 'CRITICAL' | 'WARNING'
export type ReviewStatus = 'OPEN' | 'RESOLVED' | 'ACKNOWLEDGED' | 'DISMISSED'

export type ReviewAuditNote = {
  resolvedBy: string
  resolvedAt: string
  note: string
  changes: string[]
}

export type ReviewIssue = {
  id: string
  severity: ReviewSeverity
  issueType: string
  sourceRecord: string
  explanation: string
  suggestedAction: string
  status: ReviewStatus
  rowNumber?: number
  auditNote?: ReviewAuditNote
}

export type CsvValidationResult = {
  rows: CsvEventRecord[]
  importableRows: CsvEventRecord[]
  issues: ReviewIssue[]
  blockingRows: number[]
  missingColumns: string[]
  uncertainRows: number[]
}

export function filterDuplicateEventRecords(records: CsvEventRecord[], existingEventIds: Iterable<string>) {
  const seen = new Set(existingEventIds)
  const uniqueRecords: CsvEventRecord[] = []
  const duplicateIds: string[] = []
  for (const record of records) {
    if (seen.has(record.event_id)) {
      duplicateIds.push(record.event_id)
      continue
    }
    seen.add(record.event_id)
    uniqueRecords.push(record)
  }
  return { uniqueRecords, duplicateIds }
}

const validEventTypes = new Set<string>(organisationEventTypes)
const validConfidence = new Set(['high', 'medium', 'low'])
const personEventTypes = new Set(['PERSON_JOINED', 'PERSON_PROMOTED', 'PERSON_TRANSFERRED', 'MANAGER_CHANGED', 'REPORTING_LINE_CHANGED', 'PERSON_EXITED'])
const assignmentEventTypes = new Set(['PERSON_JOINED', 'PERSON_PROMOTED', 'PERSON_TRANSFERRED'])

function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const parsed = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
}

function issue(id: string, severity: ReviewSeverity, issueType: string, sourceRecord: string, explanation: string, suggestedAction: string, rowNumber?: number): ReviewIssue {
  return { id, severity, issueType, sourceRecord, explanation, suggestedAction, status: 'OPEN', rowNumber }
}

function normaliseRow(row: Partial<CsvEventRecord>): CsvEventRecord {
  return Object.fromEntries(CSV_COLUMNS.map((column) => [column, String(row[column] ?? '').trim()])) as CsvEventRecord
}

export function parseAndValidateCsv(csv: string): CsvValidationResult {
  const parsed = Papa.parse<Partial<CsvEventRecord>>(csv, { header: true, skipEmptyLines: 'greedy', transformHeader: (header) => header.trim() })
  const headers = parsed.meta.fields ?? []
  const missingColumns = CSV_COLUMNS.filter((column) => !headers.includes(column))
  const rows = parsed.data.map(normaliseRow)
  const issues: ReviewIssue[] = []
  const blockingRows = new Set<number>()
  const uncertainRows = new Set<number>()
  const knownPeople = new Set(people.map((person) => person.id))
  const knownRoles = new Set(roles.map((role) => role.id))

  missingColumns.forEach((column) => issues.push(issue(`missing-column-${column}`, 'CRITICAL', 'MISSING_COLUMN', 'CSV header', `Required column "${column}" is missing.`, 'Add the column and upload the file again.')))

  rows.forEach((row, index) => {
    const rowNumber = index + 2
    const reference = row.event_id || `Row ${rowNumber}`
    const block = (type: string, explanation: string, action: string) => {
      blockingRows.add(rowNumber)
      issues.push(issue(`${type}-${rowNumber}`, 'CRITICAL', type, reference, explanation, action, rowNumber))
    }
    const warn = (type: string, explanation: string, action: string) => {
      uncertainRows.add(rowNumber)
      issues.push(issue(`${type}-${rowNumber}`, 'WARNING', type, reference, explanation, action, rowNumber))
    }

    if (!row.event_id) block('MISSING_REQUIRED_ID', 'Event ID cannot be blank.', 'Add a stable event ID.')
    if (!row.role_id) block('MISSING_REQUIRED_ID', 'Role ID cannot be blank.', 'Add the role ID referenced by this event.')
    if (personEventTypes.has(row.event_type) && !row.person_id) block('MISSING_REQUIRED_ID', 'Person ID is required for this event type.', 'Add the referenced person ID.')
    if (!validDate(row.effective_date)) block('INVALID_DATE', `"${row.effective_date || 'blank'}" is not a valid date.`, 'Use a real date in YYYY-MM-DD format.')
    if (!validEventTypes.has(row.event_type)) block('UNKNOWN_EVENT_TYPE', `"${row.event_type || 'blank'}" is not a recognised event type.`, 'Use one of the supported Setel Journey event types.')
    if (!validConfidence.has(row.confidence.toLowerCase())) block('INVALID_CONFIDENCE', `"${row.confidence || 'blank'}" is not a recognised confidence level.`, 'Use high, medium or low.')
    if (row.headcount && (!Number.isFinite(Number(row.headcount)) || Number(row.headcount) < 0)) block('INVALID_HEADCOUNT', 'Headcount cannot be negative or non-numeric.', 'Enter zero or a positive number.')
    if (row.person_id && !knownPeople.has(row.person_id)) warn('UNKNOWN_PERSON_REFERENCE', `Person ${row.person_id} is not in the current people register.`, 'Confirm the person ID or create the person before reconciling this event.')
    if (row.role_id && !knownRoles.has(row.role_id)) warn('UNKNOWN_ROLE_REFERENCE', `Role ${row.role_id} is not in the current role register.`, 'Confirm the role ID or create the role before reconciling this event.')
    if (row.manager_person_id && !knownPeople.has(row.manager_person_id)) warn('UNKNOWN_PERSON_REFERENCE', `Manager ${row.manager_person_id} is not in the current people register.`, 'Confirm the manager person ID.')
    if (row.confidence.toLowerCase() === 'low') warn('LOW_CONFIDENCE_EVENT', 'This event is marked as low confidence.', 'Verify it against an authoritative HR or manager source.')
  })

  const assignmentGroups = new Map<string, Array<{ row: CsvEventRecord; rowNumber: number }>>()
  rows.forEach((row, index) => {
    if (!row.person_id || !assignmentEventTypes.has(row.event_type)) return
    const key = `${row.person_id}:${row.effective_date}`
    assignmentGroups.set(key, [...(assignmentGroups.get(key) ?? []), { row, rowNumber: index + 2 }])
  })
  for (const group of assignmentGroups.values()) {
    if (new Set(group.map((item) => item.row.role_id)).size > 1) {
      const rowNumbers = group.map((item) => item.rowNumber)
      rowNumbers.forEach((rowNumber) => uncertainRows.add(rowNumber))
      issues.push(issue(`overlapping-assignment-${rowNumbers.join('-')}`, 'WARNING', 'OVERLAPPING_ASSIGNMENTS', group.map((item) => item.row.event_id).join(', '), 'Multiple role assignments begin for the same person on the same date.', 'Confirm which role was active or add explicit assignment end dates.', rowNumbers[0]))
    }
  }

  const peopleWithTransfer = new Set(rows.filter((row) => row.event_type === 'PERSON_TRANSFERRED').map((row) => row.person_id))
  for (const personId of peopleWithTransfer) {
    const personAssignments = assignments.filter((assignment) => assignment.personId === personId).sort((a, b) => a.startDate.localeCompare(b.startDate))
    const incomplete = personAssignments.find((assignment, index) => !assignment.endDate && personAssignments[index + 1])
    if (incomplete) {
      const sourceRowIndex = rows.findIndex((row) => row.person_id === personId && row.event_type === 'PERSON_TRANSFERRED')
      const rowNumber = sourceRowIndex + 2
      uncertainRows.add(rowNumber)
      issues.push(issue(`missing-assignment-end-${personId}`, 'WARNING', 'MISSING_ASSIGNMENT_END_DATE', rows[sourceRowIndex].event_id, 'A later assignment exists, but the preceding assignment has no end date.', 'Confirm the transition date and close the preceding assignment.', rowNumber))
    }
  }

  const managerGroups = new Map<string, Array<{ row: CsvEventRecord; rowNumber: number }>>()
  rows.forEach((row, index) => {
    if (row.event_type !== 'MANAGER_CHANGED' || !row.person_id) return
    managerGroups.set(row.person_id, [...(managerGroups.get(row.person_id) ?? []), { row, rowNumber: index + 2 }])
  })
  for (const [personId, group] of managerGroups) {
    if (new Set(group.map((item) => item.row.effective_date)).size > 1) {
      group.forEach((item) => uncertainRows.add(item.rowNumber))
      issues.push(issue(`conflicting-manager-${personId}`, 'WARNING', 'CONFLICTING_MANAGER_RECORDS', group.map((item) => item.row.event_id).join(', '), 'Manager-change records disagree about the effective date.', 'Compare the source files and confirm the authoritative date.', group[0].rowNumber))
    }
  }

  parsed.errors.forEach((error, index) => issues.push(issue(`parse-error-${index}`, 'CRITICAL', 'CSV_PARSE_ERROR', `Row ${(error.row ?? 0) + 2}`, error.message, 'Correct the CSV formatting and upload again.', (error.row ?? 0) + 2)))
  const deduplicatedIssues = [...new Map(issues.map((item) => [`${item.issueType}:${item.sourceRecord}:${item.explanation}`, item])).values()]
  return {
    rows,
    importableRows: missingColumns.length ? [] : rows.filter((_, index) => !blockingRows.has(index + 2)),
    issues: deduplicatedIssues,
    blockingRows: [...blockingRows],
    missingColumns,
    uncertainRows: [...uncertainRows],
  }
}

export function createDemoReviewIssues(): ReviewIssue[] {
  return [
    issue('demo-manager-conflict', 'CRITICAL', 'CONFLICTING_MANAGER_RECORDS', 'event-011, event-012', 'Aina’s manager change is recorded as both 1 March and 15 March 2025.', 'Confirm the effective date using the manager confirmation email.'),
    issue('demo-missing-end', 'CRITICAL', 'MISSING_ASSIGNMENT_END_DATE', 'assignment-aina-mobility-amir', 'Aina’s earlier Mobility Intelligence assignment has no end date.', 'Confirm whether the assignment ended on 14 March 2025.'),
    issue('demo-vacancy', 'WARNING', 'ROLE_WITHOUT_OCCUPANT', 'role-ev-charging-platform-lead', 'EV Charging Platform Lead has approved headcount but no occupant.', 'Confirm that the vacancy remains open.'),
    issue('demo-department-spelling', 'WARNING', 'INCONSISTENT_DEPARTMENT', 'event-import-017', 'The source uses both "Mobility Intelligence" and "Mobility Intel".', 'Standardise the department after confirming the intended name.'),
    issue('demo-infererror-event', 'WARNING', 'LOW_CONFIDENCE_EVENT', 'event-019', 'Kavitha’s manager change was inferred from a meeting roster.', 'Verify the reporting line with Product Management.'),
  ]
}
