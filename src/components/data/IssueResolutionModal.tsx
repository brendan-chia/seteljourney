import { useState } from 'react'
import { AlertTriangle, CheckCircle2, X } from 'lucide-react'
import type { ReviewIssue } from '../../data/csvImport'
import type { ResolutionDraft } from '../../data/resolution'

type Props = {
  issue: ReviewIssue | null
  onClose: () => void
  onApply: (draft: ResolutionDraft) => void
}

const issueCopy: Record<string, { current: string; proposed: string }> = {
  CONFLICTING_MANAGER_RECORDS: {
    current: 'Manager change recorded on both 1 March 2025 and 15 March 2025.',
    proposed: 'Retain one confirmed date and mark the rejected source record as superseded.',
  },
  MISSING_ASSIGNMENT_END_DATE: {
    current: 'assignment-aina-mobility-amir has no end date.',
    proposed: 'Close the assignment before Aina’s next assignment begins on 15 March 2025.',
  },
  ROLE_WITHOUT_OCCUPANT: {
    current: 'EV Charging Platform Lead is approved and currently vacant.',
    proposed: 'Acknowledge it as an intentional open vacancy without assigning an occupant.',
  },
  INCONSISTENT_DEPARTMENT: {
    current: 'Matching records contain “Mobility Intelligence” and “Mobility Intel”.',
    proposed: 'Use one canonical department value across matching records.',
  },
  LOW_CONFIDENCE_EVENT: {
    current: 'event-019 is inferred from a meeting roster at 42% confidence.',
    proposed: 'Confirm it with evidence and raise confidence to HIGH, or reject it from reconstructed history.',
  },
}

function initialNote(issueType: string) {
  if (issueType === 'CONFLICTING_MANAGER_RECORDS') return 'Confirmed using manager confirmation email.'
  if (issueType === 'MISSING_ASSIGNMENT_END_DATE') return 'Confirmed against the subsequent manager assignment.'
  if (issueType === 'ROLE_WITHOUT_OCCUPANT') return 'Approved requisition remains open.'
  if (issueType === 'INCONSISTENT_DEPARTMENT') return 'Standardised using the Product & Technology operating model.'
  return ''
}

export function IssueResolutionModal({ issue, onClose, onApply }: Props) {
  const [confirmedDate, setConfirmedDate] = useState<'2025-03-01' | '2025-03-15'>('2025-03-15')
  const [endDate, setEndDate] = useState('2025-03-14')
  const [canonicalDepartment, setCanonicalDepartment] = useState<'Mobility Intelligence' | 'Mobility Intel'>('Mobility Intelligence')
  const [inferredDecision, setInferredDecision] = useState<'CONFIRM' | 'REJECT'>('CONFIRM')
  const [note, setNote] = useState(issue ? initialNote(issue.issueType) : '')
  const [error, setError] = useState('')

  if (!issue) return null
  const copy = issueCopy[issue.issueType] ?? { current: issue.sourceRecord, proposed: issue.suggestedAction }
  const noteRequired = issue.issueType === 'CONFLICTING_MANAGER_RECORDS' || (issue.issueType === 'LOW_CONFIDENCE_EVENT' && inferredDecision === 'CONFIRM')

  const apply = () => {
    setError('')
    if (noteRequired && !note.trim()) {
      setError(issue.issueType === 'LOW_CONFIDENCE_EVENT' ? 'An evidence source is required to confirm this event.' : 'A resolution note is required.')
      return
    }
    try {
      onApply({ confirmedDate, endDate, canonicalDepartment, inferredDecision, note })
    } catch (resolutionError) {
      setError(resolutionError instanceof Error ? resolutionError.message : 'The resolution could not be applied.')
    }
  }

  return <div className="fixed inset-0 z-[80] grid place-items-center bg-setel-950/55 p-4 backdrop-blur-[2px]" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
    <section role="dialog" aria-modal="true" aria-labelledby="resolution-title" className="max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl">
      <header className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-slate-200 bg-white/95 px-6 py-5 backdrop-blur"><div><p className="text-xs font-bold text-setel-700">Resolve data issue</p><h2 id="resolution-title" className="mt-1 text-lg font-bold text-slate-950">{issue.issueType.replaceAll('_', ' ')}</h2></div><button aria-label="Close resolution modal" title="Close resolution modal" onClick={onClose} className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-slate-500 hover:bg-slate-100"><X size={19} /></button></header>
      <div className="space-y-5 p-6">
        <div className="rounded-xl border border-warning-200 bg-warning-50 p-4"><p className="text-xs font-bold text-warning-800">Issue explanation</p><p className="mt-1 text-sm leading-6 text-warning-900">{issue.explanation}</p></div>
        <div className="grid gap-3 md:grid-cols-2"><div className="rounded-xl bg-slate-50 p-4"><p className="text-xs font-bold text-slate-500">Current value</p><p className="mt-2 text-sm leading-6 text-slate-800">{copy.current}</p></div><div className="rounded-xl bg-setel-50 p-4"><p className="text-xs font-bold text-setel-700">Proposed correction</p><p className="mt-2 text-sm leading-6 text-setel-900">{copy.proposed}</p></div></div>

        {issue.issueType === 'CONFLICTING_MANAGER_RECORDS' && <fieldset><legend className="text-sm font-bold text-slate-900">Confirmed effective date</legend><div className="mt-3 grid gap-3 sm:grid-cols-2">{[['2025-03-01', '1 March 2025', 'March 2025 organisation chart'], ['2025-03-15', '15 March 2025', 'Manager confirmation email']].map(([value, label, source]) => <label key={value} className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 ${confirmedDate === value ? 'border-setel-500 bg-setel-50' : 'border-slate-200'}`}><input type="radio" name="confirmed-date" value={value} checked={confirmedDate === value} onChange={() => setConfirmedDate(value as typeof confirmedDate)} className="mt-1 accent-setel-700" /><span><span className="block text-sm font-bold text-slate-900">{label}</span><span className="mt-1 block text-xs text-slate-500">{source}</span></span></label>)}</div></fieldset>}

        {issue.issueType === 'MISSING_ASSIGNMENT_END_DATE' && <label className="block"><span className="text-sm font-bold text-slate-900">Assignment end date</span><input type="date" min="2024-11-01" max="2025-03-14" value={endDate} onChange={(event) => setEndDate(event.target.value)} className="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-semibold text-slate-800" /><span className="mt-2 block text-xs text-slate-500">Must be earlier than the next assignment on 15 March 2025.</span></label>}

        {issue.issueType === 'ROLE_WITHOUT_OCCUPANT' && <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-setel-400 bg-setel-50 p-4"><input type="radio" checked readOnly className="mt-1 accent-setel-700" /><span><span className="block text-sm font-bold text-setel-950">Confirmed open vacancy</span><span className="mt-1 block text-xs leading-5 text-setel-800">Acknowledge the approved vacancy and keep the role vacant on the map.</span></span></label>}

        {issue.issueType === 'INCONSISTENT_DEPARTMENT' && <fieldset><legend className="text-sm font-bold text-slate-900">Canonical department value</legend><div className="mt-3 grid gap-3 sm:grid-cols-2">{(['Mobility Intelligence', 'Mobility Intel'] as const).map((value) => <label key={value} className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 text-sm font-bold ${canonicalDepartment === value ? 'border-setel-500 bg-setel-50 text-setel-950' : 'border-slate-200 text-slate-700'}`}><input type="radio" name="canonical-department" checked={canonicalDepartment === value} onChange={() => setCanonicalDepartment(value)} className="accent-setel-700" />{value}</label>)}</div></fieldset>}

        {issue.issueType === 'LOW_CONFIDENCE_EVENT' && <fieldset><legend className="text-sm font-bold text-slate-900">Decision</legend><div className="mt-3 grid gap-3 sm:grid-cols-2">{([['CONFIRM', 'Confirm event', 'Keep it and update confidence to HIGH.'], ['REJECT', 'Reject event', 'Exclude it from reconstructed history.']] as const).map(([value, label, detail]) => <label key={value} className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 ${inferredDecision === value ? 'border-setel-500 bg-setel-50' : 'border-slate-200'}`}><input type="radio" name="infererror-decision" checked={inferredDecision === value} onChange={() => { setInferredDecision(value); setNote('') }} className="mt-1 accent-setel-700" /><span><span className="block text-sm font-bold text-slate-900">{label}</span><span className="mt-1 block text-xs text-slate-500">{detail}</span></span></label>)}</div></fieldset>}

        <label className="block"><span className="text-sm font-bold text-slate-900">{issue.issueType === 'LOW_CONFIDENCE_EVENT' && inferredDecision === 'CONFIRM' ? 'Evidence source' : 'Evidence or resolution note'}{noteRequired ? ' *' : ''}</span><textarea value={note} onChange={(event) => setNote(event.target.value)} rows={3} placeholder={issue.issueType === 'LOW_CONFIDENCE_EVENT' ? inferredDecision === 'CONFIRM' ? 'e.g. August 2026 HRIS reporting-line export' : 'Explain why the inference was rejected' : 'Document the evidence used for this decision'} className="mt-2 w-full resize-none rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm leading-6 text-slate-800 placeholder:text-slate-400" /></label>
        {error && <div role="alert" className="flex items-start gap-3 rounded-xl border border-error-200 bg-error-50 p-4 text-sm text-error-800"><AlertTriangle size={18} className="mt-0.5 shrink-0" />{error}</div>}
      </div>
      <footer className="sticky bottom-0 flex justify-end gap-3 border-t border-slate-200 bg-white/95 px-6 py-4 backdrop-blur"><button onClick={onClose} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-50">Cancel</button><button onClick={apply} className="flex items-center gap-2 rounded-xl bg-setel-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-setel-800"><CheckCircle2 size={17} />Apply Resolution</button></footer>
    </section>
  </div>
}
