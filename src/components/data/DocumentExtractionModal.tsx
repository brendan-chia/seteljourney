import { useEffect, useMemo, useRef, useState } from 'react'
import { AlertTriangle, ArrowRight, Check, CheckCircle2, Download, FileText, LoaderCircle, Pencil, RefreshCw, ShieldCheck, Sparkles, UploadCloud, X } from 'lucide-react'
import {
  addApprovedEvent, aiExtractionAudits, buildApprovedEvent, extractionEventTypes, findEventConflict, people,
  proposalProblems, type AIExtractionAudit, type ExtractedEventProposal, type ExtractionDocument, type OrganisationEvent,
} from '../../data'
import type { ReviewIssue } from '../../data/csvImport'

type Status = 'CHECKING' | 'CONNECTED' | 'OLLAMA_OFFLINE' | 'NO_MODEL_SELECTED' | 'MODEL_UNAVAILABLE' | 'REQUEST_TIMED_OUT'
type ExtractionResult = { proposals: ExtractedEventProposal[]; document: ExtractionDocument; modelName: string; localProcessing: boolean }
type Props = { open: boolean; onClose: () => void; onHistoryChanged: (message: string, issues: ReviewIssue[]) => void }

const inputClass = 'mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-setel-500 focus:ring-2 focus:ring-setel-100'
const labelClass = 'text-[11px] font-bold uppercase tracking-wide text-slate-500'

function valueOrAbsent(value: string | number | null) { return value === null || value === '' ? 'Not found' : String(value) }
function displayEventType(value: string) { return value.replaceAll('_', ' ').toLowerCase().replace(/^./, (character) => character.toUpperCase()) }

export function DocumentExtractionModal({ open, onClose, onHistoryChanged }: Props) {
  const fileInput = useRef<HTMLInputElement>(null)
  const [step, setStep] = useState<'document' | 'review'>('document')
  const [text, setText] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [models, setModels] = useState<string[]>([])
  const [model, setModel] = useState(() => localStorage.getItem('setel-ollama-model') || '')
  const [status, setStatus] = useState<Status>('CHECKING')
  const [local, setLocal] = useState(false)
  const [result, setResult] = useState<ExtractionResult | null>(null)
  const [proposals, setProposals] = useState<ExtractedEventProposal[]>([])
  const [rejected, setRejected] = useState<Set<string>>(new Set())
  const [approved, setApproved] = useState<Set<string>>(new Set())
  const [reviewer, setReviewer] = useState('Demo HR Reviewer')
  const [reviewerRole, setReviewerRole] = useState('')
  const [note, setNote] = useState('Reviewed against the source document and confirmed for organisational history.')
  const [confirmed, setConfirmed] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const testConnection = async () => {
    setStatus('CHECKING'); setError('')
    try {
      const response = await fetch(`/api/ollama/status${model ? `?model=${encodeURIComponent(model)}` : ''}`)
      const body = await response.json() as { status?: Status; models?: string[]; localProcessing?: boolean; activeModel?: string | null }
      setModels(body.models || []); setLocal(Boolean(body.localProcessing)); setStatus(body.status || 'OLLAMA_OFFLINE')
      if (!model && body.activeModel) setModel(body.activeModel)
    } catch { setStatus('OLLAMA_OFFLINE') }
  }

  useEffect(() => { if (open) void testConnection() }, [open]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (model) localStorage.setItem('setel-ollama-model', model) }, [model])
  const statusCopy: Record<Status, string> = { CHECKING: 'Checking connection…', CONNECTED: 'Connected — model available', OLLAMA_OFFLINE: 'Ollama offline', NO_MODEL_SELECTED: 'No model selected', MODEL_UNAVAILABLE: 'Model unavailable', REQUEST_TIMED_OUT: 'Request timed out' }

  const updateProposal = <K extends keyof ExtractedEventProposal>(index: number, key: K, value: ExtractedEventProposal[K]) => {
    setProposals((current) => current.map((proposal, proposalIndex) => proposalIndex === index ? { ...proposal, [key]: value } : proposal))
  }

  const extract = async () => {
    if (!file && !text.trim()) { setError('Paste document content or choose a supported file.'); return }
    if (!model) { setError('Select an installed Ollama model before extraction.'); setStatus('NO_MODEL_SELECTED'); return }
    setLoading(true); setError('')
    try {
      const form = new FormData()
      if (file) form.append('document', file)
      else { form.append('text', text); form.append('documentName', 'pasted-document.txt'); form.append('documentType', 'text/plain') }
      form.append('modelName', model)
      const response = await fetch('/api/ai/extract-events', { method: 'POST', body: form })
      const body = await response.json() as ExtractionResult & { error?: string; message?: string }
      if (!response.ok) throw new Error(body.message || 'Document extraction failed.')
      setResult(body); setProposals(body.proposals); setLocal(body.localProcessing); setStep('review')
    } catch (caught) { setError(caught instanceof Error ? caught.message : 'Network failure. Your document input has been preserved.') }
    finally { setLoading(false) }
  }

  const makeAudit = (proposal: ExtractedEventProposal, decision: 'APPROVED' | 'REJECTED', event: OrganisationEvent | null): AIExtractionAudit => ({
    auditId: event?.auditId || `ai-audit-${crypto.randomUUID()}`, proposalId: proposal.proposalId,
    documentName: result!.document.name, documentHash: result!.document.hash, modelName: result!.modelName,
    extractedAt: result!.document.extractedAt, decision, approvedBy: reviewer || 'Demo HR Reviewer', reviewerRole: reviewerRole || null,
    decidedAt: new Date().toISOString(), approvalNote: note, originalProposal: structuredClone(proposal), finalApprovedValues: event,
  })

  const approveOne = (proposal: ExtractedEventProposal) => {
    const problems = proposalProblems(proposal)
    if (problems.length || !reviewer.trim() || !note.trim() || !confirmed || !result) { setError(problems[0] || 'Complete the HR approval fields and confirm source review.'); return }
    const auditId = `ai-audit-${crypto.randomUUID()}`
    const event = buildApprovedEvent(proposal, result.document, result.modelName, reviewer.trim(), auditId)
    const conflict = findEventConflict(event)
    if (conflict) { setError(`Possible duplicate: ${conflict.id} records the same person, event type and date. No event was added.`); return }
    addApprovedEvent(event)
    aiExtractionAudits.push({ ...makeAudit(proposal, 'APPROVED', event), auditId })
    setApproved((current) => new Set(current).add(proposal.proposalId))
    const issues: ReviewIssue[] = []
    if (proposal.previousManagerName && proposal.newManagerName) issues.push({ id: `ai-manager-review-${Date.now()}`, severity: 'WARNING', issueType: 'CONFLICTING_MANAGER_RECORDS', sourceRecord: `${event.id} · ${result.document.name}`, explanation: `The approved ${displayEventType(event.eventType).toLowerCase()} also describes a manager change. Existing reporting-line evidence must be reconciled with this source.`, suggestedAction: 'Compare both supporting passages and confirm the canonical reporting-line date.', status: 'OPEN' })
    onHistoryChanged(`${displayEventType(event.eventType)} approved and added to ${proposal.personName}'s history.${issues.length ? ' One reporting-line conflict requires review.' : ''}`, issues)
  }

  const rejectOne = (proposal: ExtractedEventProposal) => {
    if (!result || !reviewer.trim() || !note.trim()) { setError('Add a reviewer and decision note before rejecting a proposal.'); return }
    aiExtractionAudits.push(makeAudit(proposal, 'REJECTED', null)); setRejected((current) => new Set(current).add(proposal.proposalId)); setError('')
  }

  const approveAll = () => proposals.filter((proposal) => !proposalProblems(proposal).length && !approved.has(proposal.proposalId) && !rejected.has(proposal.proposalId)).forEach(approveOne)
  const close = () => { setStep('document'); setResult(null); setProposals([]); setRejected(new Set()); setApproved(new Set()); setError(''); setConfirmed(false); onClose() }
  const validCount = useMemo(() => proposals.filter((proposal) => !proposalProblems(proposal).length && !approved.has(proposal.proposalId) && !rejected.has(proposal.proposalId)).length, [proposals, approved, rejected])
  const proposalBlockers = useMemo(() => [...new Set(proposals.flatMap((proposal) => proposalProblems(proposal)))], [proposals])
  const approvalStatus = proposalBlockers.length
    ? `Blocked: ${proposalBlockers.join(' ')}`
    : !confirmed
      ? `${validCount} valid proposal${validCount === 1 ? '' : 's'} ready. Complete the HR source-review confirmation below.`
      : `${validCount} valid proposal${validCount === 1 ? '' : 's'} ready for approval.`
  if (!open) return null

  return <div className="fixed inset-0 z-[65] grid place-items-center bg-setel-950/55 p-3 backdrop-blur-[2px]" onMouseDown={(event) => event.target === event.currentTarget && close()}>
    <section role="dialog" aria-modal="true" aria-labelledby="document-extraction-title" className="max-h-[95dvh] w-full max-w-6xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200 bg-white/95 px-6 py-4 backdrop-blur"><div><p className="text-xs font-bold text-setel-700">AI-assisted · Human controlled</p><h2 id="document-extraction-title" className="mt-1 text-lg font-bold text-slate-950">Extract organisational events from a document</h2></div><button aria-label="Close document extraction" title="Close" onClick={close} className="grid h-9 w-9 place-items-center rounded-xl text-slate-500 hover:bg-slate-100"><X size={19} /></button></header>
      {step === 'document' ? <div className="grid gap-6 p-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-5"><div className="rounded-xl border border-setel-200 bg-setel-50 p-4 text-sm leading-6 text-setel-950"><ShieldCheck className="mr-2 inline text-setel-700" size={18} />Documents are processed through the configured Ollama endpoint. Proposed events require human approval before entering organisational history.{local && <strong className="ml-1">Local processing enabled.</strong>}</div>
          <div><label className="text-sm font-bold text-slate-800" htmlFor="document-text">Paste document content</label><textarea id="document-text" value={text} onChange={(event) => { setText(event.target.value); setFile(null) }} placeholder="Paste a transfer letter, organisation memo or HR record…" className="mt-2 min-h-64 w-full resize-y rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm leading-6 outline-none focus:border-setel-500 focus:ring-2 focus:ring-setel-100" /></div>
          <div className="flex items-center gap-3"><div className="h-px flex-1 bg-slate-200" /><span className="text-xs font-bold text-slate-400">OR UPLOAD</span><div className="h-px flex-1 bg-slate-200" /></div>
          <input ref={fileInput} type="file" accept=".txt,.md,.pdf,text/plain,text/markdown,application/pdf" className="hidden" onChange={(event) => setFile(event.target.files?.[0] || null)} />
          <button onClick={() => fileInput.current?.click()} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); setFile(event.dataTransfer.files?.[0] || null) }} className="grid min-h-32 w-full place-items-center rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 px-5 text-center hover:border-setel-400"><div><UploadCloud className="mx-auto text-setel-700" size={24} /><p className="mt-2 text-sm font-bold text-slate-800">{file?.name || 'Choose or drop a .txt, .md or text PDF'}</p><p className="mt-1 text-xs text-slate-500">Maximum 5 MB · Scanned PDFs are not supported</p></div></button>
          {error && <div role="alert" className="flex gap-3 rounded-xl border border-error-200 bg-error-50 p-4 text-sm text-error-800"><AlertTriangle size={18} className="shrink-0" />{error}</div>}
        </div>
        <aside className="space-y-4"><div className="rounded-2xl border border-slate-200 p-5"><div className="flex items-center justify-between"><h3 className="font-bold text-slate-900">Ollama connection</h3><span className={`h-2.5 w-2.5 rounded-full ${status === 'CONNECTED' ? 'bg-success-600' : status === 'CHECKING' ? 'bg-warning-400' : 'bg-error-500'}`} /></div><p className="mt-2 text-sm font-semibold text-slate-600">{statusCopy[status]}</p><label className={`${labelClass} mt-5 block`}>Active model<select value={model} onChange={(event) => { setModel(event.target.value); setStatus(event.target.value ? 'CHECKING' : 'NO_MODEL_SELECTED') }} className={inputClass}><option value="">Select an installed model</option>{models.map((name) => <option key={name}>{name}</option>)}</select></label><button onClick={() => void testConnection()} className="mt-3 flex items-center gap-2 text-sm font-bold text-setel-700 hover:text-setel-900"><RefreshCw size={15} />Test Connection</button></div>
          <a href="/aina-transfer-letter.txt" download className="flex items-start gap-3 rounded-2xl border border-setel-200 bg-setel-50 p-4 text-setel-900 hover:bg-setel-100"><Download size={19} className="mt-0.5 shrink-0" /><span><strong className="block text-sm">Download Aina demo letter</strong><span className="mt-1 block text-xs leading-5 text-setel-700">Fictional transfer confirmation for the live demo.</span></span></a>
          <button disabled={loading || status !== 'CONNECTED'} onClick={() => void extract()} className="flex w-full items-center justify-center gap-2 rounded-xl bg-setel-700 px-5 py-3 text-sm font-bold text-white hover:bg-setel-800 disabled:cursor-not-allowed disabled:bg-slate-300">{loading ? <LoaderCircle className="animate-spin" size={18} /> : <Sparkles size={18} />}{loading ? 'Extracting proposals…' : 'Extract Events'}</button></aside>
      </div> : <div className="space-y-6 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="font-bold text-slate-950">Review {proposals.length} proposed event{proposals.length === 1 ? '' : 's'}</h3><p className="mt-1 text-sm text-slate-500">Source: {result?.document.name} · Model: {result?.modelName}</p></div><button onClick={() => setStep('document')} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-bold text-slate-600 hover:bg-slate-50">Return to Document</button></div>
        {proposals.map((proposal, index) => {
          const problems = proposalProblems(proposal); const isRejected = rejected.has(proposal.proposalId); const isApproved = approved.has(proposal.proposalId)
          const stateStyle = problems.length ? 'border-error-300' : proposal.confidence === 'HIGH' ? 'border-setel-300' : 'border-warning-300'
          return <article key={proposal.proposalId} className={`rounded-2xl border-2 bg-white p-5 ${stateStyle} ${isRejected ? 'opacity-55' : ''}`}><div className="flex flex-wrap items-start justify-between gap-3"><div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-setel-50 text-setel-700"><FileText size={19} /></div><div><p className="font-bold text-slate-950">Proposal {index + 1}</p><p className="text-xs text-slate-500">{proposal.proposalId}</p></div></div><div className="flex gap-2"><span className={`rounded-lg px-2.5 py-1 text-xs font-bold ${proposal.confidence === 'HIGH' ? 'bg-setel-50 text-setel-700' : proposal.confidence === 'MEDIUM' ? 'bg-warning-50 text-warning-700' : 'bg-error-50 text-error-700'}`}>{proposal.confidence}</span>{isApproved && <span className="rounded-lg bg-success-50 px-2.5 py-1 text-xs font-bold text-success-700">Approved</span>}{isRejected && <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-600">Rejected</span>}</div></div>
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"><label className={labelClass}>Event type<select value={proposal.eventType} onChange={(event) => updateProposal(index, 'eventType', event.target.value as ExtractedEventProposal['eventType'])} className={inputClass}><option>UNKNOWN</option>{extractionEventTypes.map((type) => <option key={type}>{type}</option>)}</select></label><label className={labelClass}>Employee<select value={proposal.personId || ''} onChange={(event) => { const person = people.find((item) => item.id === event.target.value); updateProposal(index, 'personId', person?.id || null); updateProposal(index, 'personName', person?.name || null) }} className={inputClass}><option value="">Not found</option>{people.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}</select></label><TextField label="Effective date" type="date" value={proposal.effectiveDate} onChange={(value) => updateProposal(index, 'effectiveDate', value)} /><TextField label="Confidence reason" value={proposal.confidenceReason} onChange={(value) => updateProposal(index, 'confidenceReason', value || '')} /></div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"><TextField label="Previous role" value={proposal.previousRoleTitle} onChange={(value) => updateProposal(index, 'previousRoleTitle', value)} /><TextField label="New role" value={proposal.newRoleTitle} onChange={(value) => updateProposal(index, 'newRoleTitle', value)} /><TextField label="Previous department" value={proposal.previousDepartment} onChange={(value) => updateProposal(index, 'previousDepartment', value)} /><TextField label="New department" value={proposal.newDepartment} onChange={(value) => updateProposal(index, 'newDepartment', value)} /><TextField label="Previous manager" value={proposal.previousManagerName} onChange={(value) => updateProposal(index, 'previousManagerName', value)} /><TextField label="New manager" value={proposal.newManagerName} onChange={(value) => updateProposal(index, 'newManagerName', value)} /><NumberField label="Headcount before" value={proposal.headcountBefore} onChange={(value) => updateProposal(index, 'headcountBefore', value)} /><NumberField label="Headcount after" value={proposal.headcountAfter} onChange={(value) => updateProposal(index, 'headcountAfter', value)} /></div>
            <div className="mt-4"><label className={labelClass}>Exact supporting passage<textarea value={proposal.supportingPassage || ''} onChange={(event) => updateProposal(index, 'supportingPassage', event.target.value || null)} className={`${inputClass} min-h-20`} /></label></div>
            {(proposal.missingFields.length > 0 || proposal.warnings.length > 0 || problems.length > 0) && <div className="mt-4 grid gap-3 lg:grid-cols-2">{proposal.missingFields.length > 0 && <Notice tone="amber" title="Missing or inferred" items={proposal.missingFields} />}{[...proposal.warnings, ...problems].length > 0 && <Notice tone="red" title="Warnings to resolve" items={[...new Set([...proposal.warnings, ...problems])]} />}</div>}
            <div className="mt-5 rounded-xl bg-slate-50 p-4"><p className="text-[11px] font-bold uppercase text-slate-400">Approval diff</p><div className="mt-2 flex flex-col gap-2 text-sm sm:flex-row sm:items-center"><span className="font-semibold text-slate-500">Current organisational history: unchanged</span><ArrowRight className="text-setel-700" size={16} /><span className="font-bold text-slate-800">Add {displayEventType(proposal.eventType)} for {valueOrAbsent(proposal.personName)} on {valueOrAbsent(proposal.effectiveDate)}</span></div></div>
            {!isApproved && !isRejected && <div className="mt-4 flex flex-wrap justify-end gap-2"><button className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600"><Pencil size={14} />Edit Proposal</button><button onClick={() => rejectOne(proposal)} className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">Reject Proposal</button><button disabled={problems.length > 0} onClick={() => approveOne(proposal)} className="rounded-xl bg-setel-700 px-4 py-2 text-xs font-bold text-white hover:bg-setel-800 disabled:bg-slate-300">Approve Event</button></div>}
          </article>
        })}
        <section className="rounded-2xl border border-setel-200 bg-setel-50/60 p-5"><div className="flex items-center gap-2"><ShieldCheck size={19} className="text-setel-700" /><h3 className="font-bold text-slate-950">HR approval</h3></div><div className="mt-4 grid gap-4 md:grid-cols-3"><TextField label="Reviewer name" value={reviewer} onChange={(value) => setReviewer(value || '')} /><TextField label="Reviewer role (optional)" value={reviewerRole} onChange={(value) => setReviewerRole(value || '')} /><TextField label="Approval note" value={note} onChange={(value) => setNote(value || '')} /></div><label className="mt-4 flex cursor-pointer items-start gap-3 text-sm text-slate-700"><input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} className="mt-0.5 h-4 w-4 accent-setel-700" /><span>I reviewed the source and confirm that only explicitly supported events may enter organisational history.</span></label></section>
        {error && <div role="alert" className="flex gap-3 rounded-xl border border-error-200 bg-error-50 p-4 text-sm text-error-800"><AlertTriangle size={18} className="shrink-0" />{error}</div>}
        <div className="sticky bottom-0 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-white/95 py-4 backdrop-blur"><p role="status" className={`max-w-2xl text-xs leading-5 ${proposalBlockers.length ? 'font-semibold text-error-700' : 'text-slate-500'}`}>{approvalStatus}</p><div className="flex gap-2"><button onClick={close} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-600">Close</button><span title={!validCount ? approvalStatus : !confirmed ? 'Complete the HR source-review confirmation.' : undefined}><button aria-describedby="approval-readiness" disabled={!validCount || !confirmed || !reviewer.trim() || !note.trim()} onClick={approveAll} className="flex items-center gap-2 rounded-xl bg-setel-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-setel-800 disabled:cursor-not-allowed disabled:bg-slate-300"><Check size={17} />Approve All Valid Events</button></span></div><span id="approval-readiness" className="sr-only">{approvalStatus}</span></div>
      </div>}
    </section>
  </div>
}

function TextField({ label, value, onChange, type = 'text' }: { label: string; value: string | null; onChange: (value: string | null) => void; type?: string }) { return <label className={labelClass}>{label}<input type={type} value={value || ''} placeholder="Not found" onChange={(event) => onChange(event.target.value || null)} className={inputClass} /></label> }
function NumberField({ label, value, onChange }: { label: string; value: number | null; onChange: (value: number | null) => void }) { return <label className={labelClass}>{label}<input type="number" min="0" value={value ?? ''} placeholder="Not found" onChange={(event) => onChange(event.target.value === '' ? null : Number(event.target.value))} className={inputClass} /></label> }
function Notice({ tone, title, items }: { tone: 'amber' | 'red'; title: string; items: string[] }) { const styles = tone === 'amber' ? 'border-warning-200 bg-warning-50 text-warning-800' : 'border-error-200 bg-error-50 text-error-800'; return <div className={`rounded-xl border p-3 text-xs ${styles}`}><p className="font-bold">{title}</p><ul className="mt-1 list-disc space-y-1 pl-4">{items.map((item) => <li key={item}>{item}</li>)}</ul></div> }
