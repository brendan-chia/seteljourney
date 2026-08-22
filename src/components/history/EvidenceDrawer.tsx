import { AlertTriangle, CheckCircle2, FileText, Lightbulb, ShieldCheck, X } from 'lucide-react'
import { dataIssues, people, roles, type OrganisationEvent } from '../../data'

export function eventLabel(event: OrganisationEvent) {
  const labels: Record<OrganisationEvent['eventType'], string> = {
    ROLE_CREATED: 'Role created',
    ROLE_RENAMED: 'Role renamed',
    ROLE_SPLIT: 'Role split',
    ROLE_MERGED: 'Roles merged',
    REPORTING_LINE_CHANGED: 'Reporting line changed',
    HEADCOUNT_CHANGED: 'Headcount changed',
    PERSON_JOINED: 'Joined Setel',
    PERSON_PROMOTED: 'Promotion',
    PERSON_TRANSFERRED: 'Team transfer',
    MANAGER_CHANGED: 'Manager change',
    PERSON_EXITED: 'Exited Setel',
  }
  const label = labels[event.eventType]
  return event.sourceType === 'AI_ASSISTED_DOCUMENT_EXTRACTION' ? `${label} · AI-assisted · Human approved` : label
}

export function formatEventDate(date: string) {
  return new Intl.DateTimeFormat('en-MY', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`))
}

export function displayEventValue(value: OrganisationEvent['previousValue'] | OrganisationEvent['newValue']) {
  if (value === undefined || value === null) return 'Not recorded'
  if (typeof value === 'string') {
    return people.find((person) => person.id === value)?.name ?? roles.find((role) => role.id === value)?.title ?? value
  }
  if (typeof value === 'object') {
    const labels = Object.values(value).flatMap((item) => Array.isArray(item) ? item : [item])
    return labels.map((item) => typeof item === 'string' ? roles.find((role) => role.id === item)?.title ?? item : String(item)).join(', ')
  }
  return String(value)
}

function sourceFilename(event: OrganisationEvent) {
  if (event.sourceDocumentName) return event.sourceDocumentName
  const source = event.source.toLowerCase()
  if (source.includes('email')) return `manager-confirmation_${event.effectiveDate}.eml`
  if (source.includes('operating model')) return `operating-model_${event.effectiveDate.slice(0, 7)}.pdf`
  if (source.includes('workforce plan')) return `workforce-plan_${event.effectiveDate.slice(0, 7)}.xlsx`
  if (source.includes('organisation chart')) return `organisation-chart_${event.effectiveDate.slice(0, 7)}.csv`
  if (source.includes('payroll')) return `payroll-roster_${event.effectiveDate.slice(0, 7)}.csv`
  if (source.includes('meeting roster')) return `meeting-roster_${event.effectiveDate.slice(0, 7)}.csv`
  if (source.includes('requisition')) return `approved-requisition_${event.effectiveDate.slice(0, 7)}.pdf`
  return `hris-export_${event.effectiveDate.slice(0, 7)}.csv`
}

export function evidenceStatus(event: OrganisationEvent): 'Confirmed' | 'Inferred' | 'Conflicting' {
  const conflicts = dataIssues.some((issue) => issue.status === 'OPEN' && issue.type === 'CONFLICTING_EVENT_DATE' && issue.recordReference.includes(event.id))
  if (conflicts) return 'Conflicting'
  if (event.confidence < 0.7 || event.source.toLowerCase().includes('inferred')) return 'Inferred'
  return 'Confirmed'
}

export function ConfidenceBadge({ confidence }: { confidence: number }) {
  const tone = confidence >= 0.95 ? 'bg-setel-50 text-setel-700 ring-setel-200' : confidence >= 0.7 ? 'bg-warning-50 text-warning-700 ring-warning-200' : 'bg-error-50 text-error-700 ring-error-200'
  return <span className={`inline-flex rounded-lg px-2 py-1 text-[11px] font-bold ring-1 ring-inset ${tone}`}>{Math.round(confidence * 100)}% confidence</span>
}

export function EvidenceDrawer({ event, onClose }: { event: OrganisationEvent | null; onClose: () => void }) {
  if (!event) return null
  const status = evidenceStatus(event)
  const statusStyle = status === 'Confirmed' ? 'bg-success-50 text-success-800' : status === 'Inferred' ? 'bg-warning-50 text-warning-800' : 'bg-error-50 text-error-800'
  const StatusIcon = status === 'Confirmed' ? CheckCircle2 : status === 'Inferred' ? Lightbulb : AlertTriangle
  const rawSummary = [
    `event=${event.eventType}`,
    event.personId ? `person=${event.personId}` : null,
    event.roleId ? `role=${event.roleId}` : null,
    event.previousValue !== undefined ? `previous=${displayEventValue(event.previousValue)}` : null,
    event.newValue !== undefined ? `new=${displayEventValue(event.newValue)}` : null,
  ].filter(Boolean).join(' | ')

  return <div className="print-hide fixed inset-0 z-40 flex justify-end bg-slate-950/20" onMouseDown={(mouseEvent) => mouseEvent.target === mouseEvent.currentTarget && onClose()}>
    <aside className="h-full w-full max-w-md overflow-y-auto bg-white shadow-[-20px_0_55px_rgba(7,27,43,.16)]">
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white/95 px-6 py-5 backdrop-blur"><div><p className="text-xs font-semibold text-setel-700">Evidence record</p><h2 className="mt-1 text-lg font-bold text-slate-950">{eventLabel(event)}</h2></div><button aria-label="Close evidence" title="Close evidence" onClick={onClose} className="grid h-9 w-9 place-items-center rounded-xl text-slate-500 hover:bg-slate-100"><X size={19} /></button></div>
      <div className="space-y-6 p-6">
        {event.sourceType === 'AI_ASSISTED_DOCUMENT_EXTRACTION' && <div className="flex items-center gap-2 rounded-xl bg-setel-950 px-4 py-3 text-sm font-bold text-white"><ShieldCheck size={18} className="text-setel-300" />AI-assisted · Human approved</div>}
        <div className={`flex items-center gap-3 rounded-xl p-4 ${statusStyle}`}><StatusIcon size={20} /><div><p className="text-sm font-bold">{status} record</p><p className="mt-0.5 text-xs opacity-80">{status === 'Conflicting' ? 'Another source records a different effective date.' : status === 'Inferred' ? 'This event needs confirmation from an authoritative source.' : 'The record is supported by a reliable source.'}</p></div></div>
        <div className="grid grid-cols-2 gap-3"><div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-400">Effective date</p><p className="mt-1 text-sm font-bold text-slate-800">{formatEventDate(event.effectiveDate)}</p></div><div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-400">Confidence</p><p className="mt-1 text-sm font-bold text-slate-800">{Math.round(event.confidence * 100)}%</p></div></div>
        <div><h3 className="flex items-center gap-2 text-sm font-bold text-slate-900"><FileText size={16} />Source filename</h3><div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs text-slate-700">{sourceFilename(event)}</div><p className="mt-2 text-xs text-slate-500">{event.source}</p></div>
        <div><h3 className="text-sm font-bold text-slate-900">Raw record summary</h3><div className="mt-3 overflow-wrap-anywhere rounded-xl bg-[var(--setel-nav)] p-4 font-mono text-xs leading-6 text-slate-200">{rawSummary}</div></div>
        <div><h3 className="text-sm font-bold text-slate-900">Record interpretation</h3><p className="mt-2 text-sm leading-6 text-slate-600">{event.notes}</p></div>
        {event.evidencePassage && <div><h3 className="text-sm font-bold text-slate-900">Exact supporting passage</h3><blockquote className="mt-3 rounded-xl border-l-4 border-setel-500 bg-setel-50 p-4 text-sm leading-6 text-setel-950">“{event.evidencePassage}”</blockquote></div>}
        {event.sourceType && <div className="rounded-xl bg-slate-50 p-4 text-xs leading-6 text-slate-600"><strong className="text-slate-800">Approval audit</strong><br />Reviewed by {event.reviewerName} · {event.approvedAt ? new Date(event.approvedAt).toLocaleString('en-MY') : 'Date unavailable'}<br />Model: {event.modelName}<br />Audit ID: {event.auditId}</div>}
      </div>
    </aside>
  </div>
}
