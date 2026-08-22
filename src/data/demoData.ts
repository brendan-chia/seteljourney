import type { Assignment, DataIssue, OrganisationEvent, Person, Role } from './types'

export const DEMO_PERIOD = {
  start: '2022-01-01',
  end: '2026-08-31',
} as const

export const people: Person[] = [
  { id: 'person-aina-rahman', name: 'Aina Rahman', initials: 'AR', email: 'aina.rahman@setel.example', joinDate: '2022-01-17', status: 'ACTIVE' },
  { id: 'person-amir-hakim', name: 'Amir Hakim', initials: 'AH', email: 'amir.hakim@setel.example', joinDate: '2021-06-07', status: 'ACTIVE' },
  { id: 'person-farah-lee', name: 'Farah Lee', initials: 'FL', email: 'farah.lee@setel.example', joinDate: '2022-04-04', status: 'ACTIVE' },
  { id: 'person-daniel-tan', name: 'Daniel Tan', initials: 'DT', email: 'daniel.tan@setel.example', joinDate: '2022-07-11', status: 'ACTIVE' },
  { id: 'person-kavitha-nair', name: 'Kavitha Nair', initials: 'KN', email: 'kavitha.nair@setel.example', joinDate: '2023-02-06', status: 'ACTIVE' },
  { id: 'person-jason-lim', name: 'Jason Lim', initials: 'JL', email: 'jason.lim@setel.example', joinDate: '2023-09-18', status: 'EXITED' },
]

export const roles: Role[] = [
  { id: 'role-vp-product-technology', title: 'VP, Product & Technology', department: 'Product & Technology', parentRoleId: null, createdAt: '2021-01-01', closedAt: null, headcount: 1 },
  { id: 'role-head-product-management', title: 'Head of Product Management', department: 'Product Management', parentRoleId: 'role-vp-product-technology', createdAt: '2021-01-01', closedAt: null, headcount: 1 },
  { id: 'role-head-engineering', title: 'Head of Engineering', department: 'Engineering', parentRoleId: 'role-vp-product-technology', createdAt: '2021-01-01', closedAt: null, headcount: 1 },
  { id: 'role-product-data-analyst', title: 'Product Data Analyst', department: 'Product Analytics', parentRoleId: 'role-head-product-management', createdAt: '2022-01-01', closedAt: null, headcount: 2 },
  { id: 'role-senior-data-analyst', title: 'Senior Data Analyst', department: 'Payments Platform', parentRoleId: 'role-head-product-management', createdAt: '2023-09-01', closedAt: '2025-01-31', headcount: 1 },
  { id: 'role-product-analytics-lead', title: 'Product Analytics Lead', department: 'Product Analytics', parentRoleId: 'role-head-product-management', createdAt: '2024-07-01', closedAt: null, headcount: 1 },
  { id: 'role-mobility-intelligence-lead', title: 'Mobility Intelligence Lead', department: 'Mobility Intelligence', parentRoleId: 'role-head-product-management', createdAt: '2024-07-01', closedAt: null, headcount: 1 },
  { id: 'role-senior-mobility-analyst', title: 'Senior Mobility Analyst', department: 'Mobility Intelligence', parentRoleId: 'role-mobility-intelligence-lead', createdAt: '2024-11-01', closedAt: null, headcount: 2 },
  { id: 'role-payments-platform-engineer', title: 'Payments Platform Engineer', department: 'Payments Platform', parentRoleId: 'role-head-engineering', createdAt: '2022-07-01', closedAt: null, headcount: 3 },
  { id: 'role-ev-charging-product-manager', title: 'EV Charging Product Manager', department: 'EV Charging', parentRoleId: 'role-head-product-management', createdAt: '2023-02-01', closedAt: null, headcount: 1 },
  { id: 'role-ev-charging-platform-lead', title: 'EV Charging Platform Lead', department: 'EV Charging', parentRoleId: 'role-head-engineering', createdAt: '2026-06-01', closedAt: null, headcount: 1 },
  { id: 'role-product-manager', title: 'Product Manager', department: 'Product Management', parentRoleId: 'role-head-product-management', createdAt: '2023-09-01', closedAt: null, headcount: 2 },
]

export const assignments: Assignment[] = [
  { id: 'assignment-amir-vp', personId: 'person-amir-hakim', roleId: 'role-vp-product-technology', startDate: '2021-06-07', endDate: null, managerPersonId: null, source: 'HRIS_EXPORT', confidence: 1 },
  { id: 'assignment-farah-product-head', personId: 'person-farah-lee', roleId: 'role-head-product-management', startDate: '2024-07-01', endDate: null, managerPersonId: 'person-amir-hakim', source: 'ORG_CHART', confidence: 0.98 },
  { id: 'assignment-daniel-engineering-head', personId: 'person-daniel-tan', roleId: 'role-head-engineering', startDate: '2022-07-11', endDate: null, managerPersonId: 'person-amir-hakim', source: 'HRIS_EXPORT', confidence: 1 },
  { id: 'assignment-aina-data-analyst', personId: 'person-aina-rahman', roleId: 'role-product-data-analyst', startDate: '2022-01-17', endDate: '2023-08-31', managerPersonId: 'person-amir-hakim', source: 'HRIS_EXPORT', confidence: 1 },
  { id: 'assignment-aina-senior-data', personId: 'person-aina-rahman', roleId: 'role-senior-data-analyst', startDate: '2023-09-01', endDate: '2024-10-31', managerPersonId: 'person-amir-hakim', source: 'HRIS_EXPORT', confidence: 0.99 },
  { id: 'assignment-aina-mobility-amir', personId: 'person-aina-rahman', roleId: 'role-senior-mobility-analyst', startDate: '2024-11-01', endDate: null, managerPersonId: 'person-amir-hakim', source: 'ORG_CHART', confidence: 0.9 },
  { id: 'assignment-aina-mobility-farah', personId: 'person-aina-rahman', roleId: 'role-senior-mobility-analyst', startDate: '2025-03-15', endDate: null, managerPersonId: 'person-farah-lee', source: 'MANAGER_CONFIRMATION', confidence: 0.95 },
  { id: 'assignment-kavitha-ev-pm', personId: 'person-kavitha-nair', roleId: 'role-ev-charging-product-manager', startDate: '2023-02-06', endDate: null, managerPersonId: 'person-farah-lee', source: 'HRIS_EXPORT', confidence: 1 },
  { id: 'assignment-jason-product-manager', personId: 'person-jason-lim', roleId: 'role-product-manager', startDate: '2023-09-18', endDate: '2025-12-19', managerPersonId: 'person-farah-lee', source: 'PAYROLL_ROSTER', confidence: 0.98 },
  { id: 'assignment-jason-analytics-lead', personId: 'person-jason-lim', roleId: 'role-product-analytics-lead', startDate: '2024-07-01', endDate: '2025-12-19', managerPersonId: 'person-farah-lee', source: 'ORG_CHART', confidence: 0.96 },
]

export const organisationEvents: OrganisationEvent[] = [
  { id: 'event-001', effectiveDate: '2022-01-17', eventType: 'PERSON_JOINED', personId: 'person-aina-rahman', roleId: 'role-product-data-analyst', newValue: 'Data Analyst', source: 'January 2022 HRIS export', confidence: 1, notes: 'Aina joined the Payments Platform analytics team.' },
  { id: 'event-002', effectiveDate: '2022-07-11', eventType: 'PERSON_JOINED', personId: 'person-daniel-tan', roleId: 'role-head-engineering', source: 'July 2022 HRIS export', confidence: 1, notes: 'Daniel joined to lead Engineering.' },
  { id: 'event-003', effectiveDate: '2023-02-06', eventType: 'PERSON_JOINED', personId: 'person-kavitha-nair', roleId: 'role-ev-charging-product-manager', source: 'February 2023 HRIS export', confidence: 1, notes: 'Kavitha joined Product Management for EV Charging.' },
  { id: 'event-004', effectiveDate: '2023-06-01', eventType: 'ROLE_RENAMED', roleId: 'role-product-data-analyst', previousValue: 'Data Analyst', newValue: 'Product Data Analyst', source: 'June 2023 organisation chart', confidence: 1, notes: 'The role ID remains unchanged across the rename.' },
  { id: 'event-005', effectiveDate: '2023-09-01', eventType: 'ROLE_CREATED', roleId: 'role-senior-data-analyst', newValue: 'Senior Data Analyst', source: 'September 2023 workforce plan', confidence: 1, notes: 'Senior analytics capacity added to Payments Platform.' },
  { id: 'event-006', effectiveDate: '2023-09-01', eventType: 'PERSON_PROMOTED', personId: 'person-aina-rahman', roleId: 'role-senior-data-analyst', previousValue: 'Data Analyst', newValue: 'Senior Data Analyst', source: 'September 2023 HRIS export', confidence: 1, notes: 'Aina was promoted after twenty months.' },
  { id: 'event-007', effectiveDate: '2024-07-01', eventType: 'ROLE_SPLIT', roleId: 'role-product-data-analyst', previousValue: 'Central Product Data', newValue: { roles: ['role-product-analytics-lead', 'role-mobility-intelligence-lead'], teams: ['Product Analytics', 'Mobility Intelligence'] }, source: 'FY2025 operating model', confidence: 0.99, notes: 'The central analytics capability split into Product Analytics and Mobility Intelligence.' },
  { id: 'event-008', effectiveDate: '2024-07-01', eventType: 'ROLE_CREATED', roleId: 'role-product-analytics-lead', newValue: 'Product Analytics Lead', source: 'FY2025 operating model', confidence: 1, notes: 'Created as one outcome of the analytics split.' },
  { id: 'event-009', effectiveDate: '2024-07-01', eventType: 'ROLE_CREATED', roleId: 'role-mobility-intelligence-lead', newValue: 'Mobility Intelligence Lead', source: 'FY2025 operating model', confidence: 1, notes: 'Created as one outcome of the analytics split.' },
  { id: 'event-010', effectiveDate: '2024-11-01', eventType: 'PERSON_TRANSFERRED', personId: 'person-aina-rahman', roleId: 'role-senior-mobility-analyst', previousValue: 'Payments Platform', newValue: 'Mobility Intelligence', source: 'November 2024 HRIS export', confidence: 1, notes: 'Aina transferred with her seniority retained.' },
  { id: 'event-011', effectiveDate: '2025-03-01', eventType: 'MANAGER_CHANGED', personId: 'person-aina-rahman', roleId: 'role-senior-mobility-analyst', previousValue: 'person-amir-hakim', newValue: 'person-farah-lee', source: 'March 2025 organisation chart', confidence: 0.8, notes: 'The organisation chart shows the reporting change from 1 March.' },
  { id: 'event-012', effectiveDate: '2025-03-15', eventType: 'MANAGER_CHANGED', personId: 'person-aina-rahman', roleId: 'role-senior-mobility-analyst', previousValue: 'person-amir-hakim', newValue: 'person-farah-lee', source: 'Manager confirmation email', confidence: 0.95, notes: 'Farah confirmed the reporting change began on 15 March.' },
  { id: 'event-013', effectiveDate: '2025-03-15', eventType: 'REPORTING_LINE_CHANGED', personId: 'person-aina-rahman', roleId: 'role-senior-mobility-analyst', previousValue: 'person-amir-hakim', newValue: 'person-farah-lee', source: 'Manager confirmation email', confidence: 0.95, notes: 'Canonical reporting line uses the higher-confidence manager confirmation.' },
  { id: 'event-014', effectiveDate: '2025-08-01', eventType: 'HEADCOUNT_CHANGED', roleId: 'role-senior-mobility-analyst', previousValue: 1, newValue: 2, source: 'August 2025 workforce plan', confidence: 1, notes: 'Approved headcount increased to support mobility forecasting.' },
  { id: 'event-015', effectiveDate: '2025-12-19', eventType: 'PERSON_EXITED', personId: 'person-jason-lim', roleId: 'role-product-analytics-lead', source: 'December 2025 payroll roster', confidence: 0.98, notes: 'Jason left Setel and the analytics lead seat became vacant.' },
  { id: 'event-016', effectiveDate: '2026-02-01', eventType: 'ROLE_MERGED', roleId: 'role-product-manager', previousValue: { teams: ['Consumer Product', 'Merchant Product'] }, newValue: 'Product Management', source: '2026 product operating model', confidence: 0.93, notes: 'Two product manager pools were consolidated under Product Management.' },
  { id: 'event-017', effectiveDate: '2026-06-01', eventType: 'ROLE_CREATED', roleId: 'role-ev-charging-platform-lead', newValue: 'EV Charging Platform Lead', source: 'June 2026 approved requisition', confidence: 1, notes: 'The role is approved and remains vacant at the end of the demo period.' },
  { id: 'event-018', effectiveDate: '2026-07-01', eventType: 'HEADCOUNT_CHANGED', roleId: 'role-payments-platform-engineer', previousValue: 2, newValue: 3, source: 'July 2026 workforce plan', confidence: 1, notes: 'Payments Platform received an additional engineering position.' },
  { id: 'event-019', effectiveDate: '2026-08-01', eventType: 'REPORTING_LINE_CHANGED', personId: 'person-kavitha-nair', roleId: 'role-ev-charging-product-manager', previousValue: 'person-farah-lee', newValue: 'person-amir-hakim', source: 'Inferred from August meeting roster', confidence: 0.42, notes: 'Low-confidence inference. No authoritative HRIS record was available.' },
]

export const dataIssues: DataIssue[] = [
  { id: 'issue-missing-end-date', severity: 'HIGH', type: 'MISSING_END_DATE', recordReference: 'assignment-aina-mobility-amir', message: 'Aina has a later Mobility Intelligence assignment but the earlier assignment has no end date.', suggestedAction: 'Confirm whether the earlier assignment ended on 14 March 2025.', status: 'OPEN' },
  { id: 'issue-manager-date-conflict', severity: 'HIGH', type: 'CONFLICTING_EVENT_DATE', recordReference: 'event-011,event-012', message: 'Two sources disagree on whether Aina changed manager on 1 March or 15 March 2025.', suggestedAction: 'Use the manager confirmation date or request an HRIS audit extract.', status: 'OPEN' },
  { id: 'issue-low-confidence-event', severity: 'LOW', type: 'LOW_CONFIDENCE_EVENT', recordReference: 'event-019', message: 'Kavitha manager change was inferred from a meeting roster with 42% confidence.', suggestedAction: 'Verify the reporting line with Product Management.', status: 'OPEN' },
]

const originalDemoData = structuredClone({ people, roles, assignments, organisationEvents, dataIssues })

function restoreArray<T>(target: T[], original: T[]) {
  target.splice(0, target.length, ...structuredClone(original))
}

export function resetDemoData() {
  restoreArray(people, originalDemoData.people)
  restoreArray(roles, originalDemoData.roles)
  restoreArray(assignments, originalDemoData.assignments)
  restoreArray(organisationEvents, originalDemoData.organisationEvents)
  restoreArray(dataIssues, originalDemoData.dataIssues)
}
