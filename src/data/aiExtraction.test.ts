import { afterEach, describe, expect, it } from 'vitest'
import { addApprovedEvent, aiExtractionAudits, buildApprovedEvent, findEventConflict, proposalProblems, resetAIExtractionData, type ExtractedEventProposal } from './aiExtraction'
import { organisationEvents, resetDemoData } from './demoData'

const proposal: ExtractedEventProposal = {
  proposalId: 'proposal-test', personName: 'Aina Rahman', personId: 'person-aina-rahman', eventType: 'PERSON_TRANSFERRED', effectiveDate: '2025-03-15',
  previousRoleTitle: null, newRoleTitle: null, previousDepartment: 'Product Analytics', newDepartment: 'Mobility Intelligence',
  previousManagerName: 'Amir Hakim', newManagerName: 'Farah Lee', headcountBefore: null, headcountAfter: null,
  supportingPassage: 'Effective 15 March 2025, Aina Rahman will transfer from Product Analytics to Mobility Intelligence.',
  confidence: 'HIGH', confidenceReason: 'All critical details are explicit.', missingFields: [], warnings: [], extractionNotes: 'Confirmed transfer.',
}

afterEach(() => { resetDemoData(); resetAIExtractionData() })

describe('AI-assisted event approval', () => {
  it('blocks proposals without evidence or an effective date', () => {
    expect(proposalProblems({ ...proposal, effectiveDate: null, supportingPassage: null })).toEqual(expect.arrayContaining(['Add an explicit effective date.', 'Add exact supporting evidence.']))
  })

  it('builds traceable events without inserting automatically', () => {
    const before = organisationEvents.length
    const event = buildApprovedEvent(proposal, { name: 'letter.txt', type: 'text/plain', hash: 'abc', extractedAt: '2026-08-22T00:00:00Z' }, 'local-model', 'Demo HR Reviewer', 'audit-1')
    expect(organisationEvents).toHaveLength(before)
    expect(event).toMatchObject({ eventType: 'PERSON_TRANSFERRED', personId: 'person-aina-rahman', sourceType: 'AI_ASSISTED_DOCUMENT_EXTRACTION', sourceDocumentHash: 'abc', auditId: 'audit-1' })
    addApprovedEvent(event)
    expect(organisationEvents).toContain(event)
  })

  it('detects a possible duplicate before insertion', () => {
    const event = buildApprovedEvent(proposal, { name: 'letter.txt', type: 'text/plain', hash: 'abc', extractedAt: '2026-08-22T00:00:00Z' }, 'local-model', 'Reviewer', 'audit-2')
    addApprovedEvent(event)
    expect(findEventConflict({ ...event, id: 'second-event' })?.id).toBe(event.id)
  })
})
