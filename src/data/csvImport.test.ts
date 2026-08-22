import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { parseAndValidateCsv } from './csvImport'

describe('CSV import validation', () => {
  it('imports the sample and routes its three uncertain records to review', () => {
    const csv = readFileSync('public/sample-setel-journey.csv', 'utf8')
    const result = parseAndValidateCsv(csv)

    expect(result.rows).toHaveLength(23)
    expect(result.importableRows).toHaveLength(23)
    expect(result.blockingRows).toHaveLength(0)
    expect(result.issues.filter((issue) => issue.severity === 'WARNING')).toHaveLength(3)
    expect(result.issues.map((issue) => issue.issueType)).toEqual(expect.arrayContaining([
      'MISSING_ASSIGNMENT_END_DATE',
      'CONFLICTING_MANAGER_RECORDS',
      'LOW_CONFIDENCE_EVENT',
    ]))
  })

  it('blocks malformed rows without rejecting a valid row in the same file', () => {
    const headers = 'event_id,effective_date,event_type,person_id,person_name,role_id,role_title,department,manager_person_id,manager_name,headcount,source,confidence,notes'
    const valid = 'valid-1,2026-08-01,ROLE_CREATED,,,role-product-manager,Product Manager,Product Management,,,2,test.csv,high,Valid row'
    const invalid = ',not-a-date,NOT_REAL,,,role-product-manager,Product Manager,Product Management,,,-1,test.csv,unknown,Invalid row'
    const result = parseAndValidateCsv(`${headers}\n${valid}\n${invalid}`)

    expect(result.rows).toHaveLength(2)
    expect(result.importableRows.map((row) => row.event_id)).toEqual(['valid-1'])
    expect(result.blockingRows).toEqual([3])
  })
})
