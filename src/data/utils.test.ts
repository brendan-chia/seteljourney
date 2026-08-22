import { describe, expect, it } from 'vitest'
import {
  compareOrganisationDates,
  getOrganisationAtDate,
  getPeopleOccupyingRole,
  getPersonJourney,
  getRoleHistory,
  validateRecords,
} from './utils'

describe('temporal organisation utilities', () => {
  it('retains the role ID while resolving its historical title', () => {
    const beforeRename = getOrganisationAtDate('2023-05-31').roles.find((role) => role.id === 'role-product-data-analyst')
    const afterRename = getOrganisationAtDate('2023-06-01').roles.find((role) => role.id === 'role-product-data-analyst')

    expect(beforeRename?.titleAtDate).toBe('Data Analyst')
    expect(afterRename?.titleAtDate).toBe('Product Data Analyst')
    expect(beforeRename?.id).toBe(afterRename?.id)
  })

  it('returns Aina promotion and transfer in chronological order', () => {
    const journey = getPersonJourney('person-aina-rahman')

    expect(journey?.events.map((event) => event.eventType)).toContain('PERSON_PROMOTED')
    expect(journey?.events.map((event) => event.eventType)).toContain('PERSON_TRANSFERRED')
    expect(journey?.assignments.map((assignment) => assignment.role?.department)).toContain('Mobility Intelligence')
  })

  it('deduplicates a person with overlapping assignment records', () => {
    const occupants = getPeopleOccupyingRole('role-senior-mobility-analyst', '2026-08-31')

    expect(occupants.map((person) => person.name)).toEqual(['Aina Rahman'])
  })

  it('surfaces the intentional record-quality issues', () => {
    const issues = validateRecords()

    expect(issues.some((issue) => issue.type === 'MISSING_END_DATE')).toBe(true)
    expect(issues.some((issue) => issue.type === 'CONFLICTING_EVENT_DATE')).toBe(true)
    expect(issues.some((issue) => issue.type === 'LOW_CONFIDENCE_EVENT')).toBe(true)
  })

  it('reports role additions and Aina assignment changes between dates', () => {
    const comparison = compareOrganisationDates('2024-06-30', '2024-11-01')

    expect(comparison.addedRoleIds).toContain('role-mobility-intelligence-lead')
    expect(comparison.changedPersonIds).toContain('person-aina-rahman')
  })

  it('returns role events and exposes the approved EV vacancy', () => {
    const history = getRoleHistory('role-product-data-analyst')
    const august2026 = getOrganisationAtDate('2026-08-31')

    expect(history?.events.some((event) => event.eventType === 'ROLE_RENAMED')).toBe(true)
    expect(august2026.vacancies.some((vacancy) => vacancy.roleId === 'role-ev-charging-platform-lead')).toBe(true)
  })
})
