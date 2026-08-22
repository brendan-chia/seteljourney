import { organisationEvents, people, roles } from './demoData'
import type { OrganisationEvent, OrganisationEventType } from './types'

export const extractionEventTypes = [
  'ROLE_CREATED', 'ROLE_RENAMED', 'ROLE_SPLIT', 'ROLE_MERGED',
  'REPORTING_LINE_CHANGED', 'HEADCOUNT_CHANGED', 'PERSON_JOINED',
  'PERSON_PROMOTED', 'PERSON_TRANSFERRED', 'MANAGER_CHANGED', 'PERSON_EXITED',
] as const satisfies readonly OrganisationEventType[]

export type ExtractionEventType = OrganisationEventType | 'UNKNOWN'
export type ProposalConfidence = 'HIGH' | 'MEDIUM' | 'LOW'

export type ExtractedEventProposal = {
  proposalId: string
  personName: string | null
  personId: string | null
  eventType: ExtractionEventType
  effectiveDate: string | null
  previousRoleTitle: string | null
  newRoleTitle: string | null
  previousDepartment: string | null
  newDepartment: string | null
  previousManagerName: string | null
  newManagerName: string | null
  headcountBefore: number | null
  headcountAfter: number | null
  supportingPassage: string | null
  confidence: ProposalConfidence
  confidenceReason: string
  missingFields: string[]
  warnings: string[]
  extractionNotes: string
}

export type ExtractionDocument = { name: string; type: string; hash: string; extractedAt: string }

export type AIExtractionAudit = {
  auditId: string
  proposalId: string
  documentName: string
  documentHash: string
  modelName: string
  extractedAt: string
  decision: 'APPROVED' | 'REJECTED'
  approvedBy: string
  reviewerRole: string | null
  decidedAt: string
  approvalNote: string
  originalProposal: ExtractedEventProposal
  finalApprovedValues: OrganisationEvent | null
}

export const aiExtractionAudits: AIExtractionAudit[] = []
export function resetAIExtractionData() { aiExtractionAudits.splice(0) }

export function proposalProblems(proposal: ExtractedEventProposal) {
  const problems: string[] = []
  if (proposal.eventType === 'UNKNOWN') problems.push('Choose a recognised event type.')
  if (!proposal.personId || !people.some((person) => person.id === proposal.personId)) problems.push('Confirm a matching employee.')
  if (!proposal.effectiveDate) problems.push('Add an explicit effective date.')
  if (!proposal.supportingPassage) problems.push('Add exact supporting evidence.')
  if (proposal.warnings.some((warning) => /conflict|contradict|ambiguous/i.test(warning))) problems.push('Resolve the highlighted conflict or ambiguity.')
  return problems
}

function matchingRoleId(proposal: ExtractedEventProposal) {
  const title = proposal.newRoleTitle ?? proposal.previousRoleTitle
  const department = proposal.newDepartment ?? proposal.previousDepartment
  const candidates = roles.filter((role) => (!title || role.title.toLowerCase() === title.toLowerCase()) && (!department || role.department.toLowerCase() === department.toLowerCase()))
  return candidates.length === 1 ? candidates[0].id : undefined
}

function eventValues(proposal: ExtractedEventProposal) {
  if (proposal.eventType === 'HEADCOUNT_CHANGED') return { previousValue: proposal.headcountBefore, newValue: proposal.headcountAfter }
  if (proposal.eventType === 'MANAGER_CHANGED' || proposal.eventType === 'REPORTING_LINE_CHANGED') return { previousValue: proposal.previousManagerName, newValue: proposal.newManagerName }
  if (proposal.eventType === 'PERSON_TRANSFERRED') return { previousValue: proposal.previousDepartment, newValue: proposal.newDepartment }
  return { previousValue: proposal.previousRoleTitle ?? proposal.previousDepartment, newValue: proposal.newRoleTitle ?? proposal.newDepartment }
}

export function buildApprovedEvent(proposal: ExtractedEventProposal, document: ExtractionDocument, modelName: string, reviewerName: string, auditId: string): OrganisationEvent {
  if (proposal.eventType === 'UNKNOWN' || !proposal.effectiveDate || !proposal.personId || !proposal.supportingPassage) throw new Error('Proposal is not ready for approval.')
  const values = eventValues(proposal)
  return {
    id: `ai-event-${crypto.randomUUID()}`,
    effectiveDate: proposal.effectiveDate as OrganisationEvent['effectiveDate'], eventType: proposal.eventType,
    personId: proposal.personId, roleId: matchingRoleId(proposal), previousValue: values.previousValue, newValue: values.newValue,
    source: document.name, confidence: proposal.confidence === 'HIGH' ? 1 : proposal.confidence === 'MEDIUM' ? 0.7 : 0.4,
    notes: proposal.extractionNotes || proposal.confidenceReason, sourceType: 'AI_ASSISTED_DOCUMENT_EXTRACTION',
    sourceDocumentName: document.name, sourceDocumentHash: document.hash, evidencePassage: proposal.supportingPassage,
    modelName, reviewerName, approvedAt: new Date().toISOString(), auditId,
  }
}

export function findEventConflict(event: OrganisationEvent) {
  return organisationEvents.find((existing) => existing.recordStatus !== 'REJECTED' && existing.eventType === event.eventType && existing.personId === event.personId && existing.effectiveDate === event.effectiveDate)
}

export function addApprovedEvent(event: OrganisationEvent) { organisationEvents.push(event) }
