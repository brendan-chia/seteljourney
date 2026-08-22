import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createDemoReviewIssues, filterDuplicateEventRecords, parseAndValidateCsv } from './csvImport'
import { assignments, organisationEvents, resetDemoData } from './demoData'
import { applyIssueResolution } from './resolution'
import { getPeopleOccupyingRole, getPersonJourney, validateRecords } from './utils'

function demoIssue(type: string) {
  const issue = createDemoReviewIssues().find((item) => item.issueType === type)
  if (!issue) throw new Error(`Missing demo issue ${type}`)
  return issue
}

describe('issue resolution mutations', () => {
  beforeEach(resetDemoData)
  afterEach(resetDemoData)

  it('confirms 15 March and supersedes the conflicting manager record', () => {
    const result = applyIssueResolution(demoIssue('CONFLICTING_MANAGER_RECORDS'), {
      confirmedDate: '2025-03-15',
      note: 'Confirmed using manager confirmation email.',
    }, [])

    expect(result.status).toBe('RESOLVED')
    expect(organisationEvents.find((event) => event.id === 'event-011')?.recordStatus).toBe('SUPERSEDED')
    expect(organisationEvents.find((event) => event.id === 'event-012')?.recordStatus).toBe('ACTIVE')
    expect(getPersonJourney('person-aina-rahman')?.events.some((event) => event.id === 'event-011')).toBe(false)
    expect(validateRecords().filter((issue) => issue.status === 'OPEN' && issue.type === 'CONFLICTING_EVENT_DATE')).toHaveLength(0)
  })

  it('closes Aina’s assignment and prevents overlap with the next assignment', () => {
    const issue = demoIssue('MISSING_ASSIGNMENT_END_DATE')
    expect(() => applyIssueResolution(issue, { endDate: '2025-03-15', note: 'Invalid overlap.' }, [])).toThrow(/before the next assignment/)

    applyIssueResolution(issue, { endDate: '2025-03-14', note: 'Confirmed against the next assignment.' }, [])
    expect(assignments.find((assignment) => assignment.id === 'assignment-aina-mobility-amir')?.endDate).toBe('2025-03-14')
  })

  it('acknowledges an approved vacancy without creating an occupant', () => {
    const result = applyIssueResolution(demoIssue('ROLE_WITHOUT_OCCUPANT'), { note: 'Approved requisition remains open.' }, [])

    expect(result.status).toBe('ACKNOWLEDGED')
    expect(getPeopleOccupyingRole('role-ev-charging-platform-lead', '2026-08-31')).toEqual([])
  })

  it('normalises imported department values to the selected canonical value', () => {
    const sample = parseAndValidateCsv('event_id,effective_date,event_type,person_id,person_name,role_id,role_title,department,manager_person_id,manager_name,headcount,source,confidence,notes\nevent-import-017,2026-01-01,ROLE_CREATED,,,role-product-manager,Product Manager,Mobility Intel,,,1,test.csv,high,Test').importableRows
    const result = applyIssueResolution(demoIssue('INCONSISTENT_DEPARTMENT'), {
      canonicalDepartment: 'Mobility Intelligence',
      note: 'Canonical operating-model name.',
    }, sample)

    expect(result.records[0].department).toBe('Mobility Intelligence')
  })

  it('rejects an inferred event from history and reset restores original data', () => {
    applyIssueResolution(demoIssue('LOW_CONFIDENCE_EVENT'), { inferredDecision: 'REJECT', note: 'No supporting evidence.' }, [])
    expect(getPersonJourney('person-kavitha-nair')?.events.some((event) => event.id === 'event-019')).toBe(false)

    resetDemoData()
    expect(organisationEvents.find((event) => event.id === 'event-019')?.recordStatus).toBeUndefined()
    expect(organisationEvents.find((event) => event.id === 'event-019')?.confidence).toBe(0.42)
    expect(assignments.find((assignment) => assignment.id === 'assignment-aina-mobility-amir')?.endDate).toBeNull()
  })
})

describe('duplicate event filtering', () => {
  it('skips a CSV event ID that has already been imported', () => {
    const csv = 'event_id,effective_date,event_type,person_id,person_name,role_id,role_title,department,manager_person_id,manager_name,headcount,source,confidence,notes\nevent-001,2022-01-17,PERSON_JOINED,person-aina-rahman,Aina Rahman,role-product-data-analyst,Data Analyst,Product Analytics,person-amir-hakim,Amir Hakim,1,test.csv,high,Test'
    const rows = parseAndValidateCsv(csv).importableRows
    const result = filterDuplicateEventRecords(rows, ['event-001'])

    expect(result.uniqueRecords).toHaveLength(0)
    expect(result.duplicateIds).toEqual(['event-001'])
  })
})
