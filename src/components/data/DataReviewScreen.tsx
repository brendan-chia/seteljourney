import { useMemo, useState } from 'react'
import { AlertTriangle, CheckCircle2, CircleAlert, FileSearch, Import, ShieldCheck } from 'lucide-react'
import type { ReviewIssue, ReviewStatus } from '../../data/csvImport'
import type { ResolutionDraft } from '../../data/resolution'
import { IssueResolutionModal } from './IssueResolutionModal'

type Props = {
  issues: ReviewIssue[]
  onResolveIssue: (issue: ReviewIssue, draft: ResolutionDraft) => void
  onUpdateIssue: (issueId: string, status: ReviewStatus) => void
  onImport: () => void
}

function statusStyle(status: ReviewStatus) {
  if (status === 'RESOLVED') return 'bg-success-50 text-success-700'
  if (status === 'ACKNOWLEDGED') return 'bg-setel-100 text-setel-800'
  if (status === 'DISMISSED') return 'bg-slate-100 text-slate-500'
  return 'bg-setel-50 text-setel-700'
}

export function DataReviewScreen({ issues, onResolveIssue, onUpdateIssue, onImport }: Props) {
  const [severity, setSeverity] = useState('ALL')
  const [issueType, setIssueType] = useState('ALL')
  const [selectedIssue, setSelectedIssue] = useState<ReviewIssue | null>(null)
  const issueTypes = [...new Set(issues.map((issue) => issue.issueType))].sort()
  const filtered = useMemo(
    () => issues.filter((issue) => (severity === 'ALL' || issue.severity === severity) && (issueType === 'ALL' || issue.issueType === issueType)),
    [issues, severity, issueType],
  )
  const open = issues.filter((issue) => issue.status === 'OPEN').length
  const critical = issues.filter((issue) => issue.status === 'OPEN' && issue.severity === 'CRITICAL').length
  const warnings = issues.filter((issue) => issue.status === 'OPEN' && issue.severity === 'WARNING').length
  const closed = issues.filter((issue) => issue.status !== 'OPEN').length

  const metrics = [
    { label: 'Total issues', value: open, icon: FileSearch, style: 'bg-slate-100 text-slate-600' },
    { label: 'Critical issues', value: critical, icon: CircleAlert, style: 'bg-error-50 text-error-700' },
    { label: 'Warnings', value: warnings, icon: AlertTriangle, style: 'bg-warning-50 text-warning-700' },
    { label: 'Resolved issues', value: closed, icon: CheckCircle2, style: 'bg-success-50 text-success-700' },
  ]

  return <div className="space-y-5">
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      {metrics.map(({ label, value, icon: Icon, style }) => <section key={label} className="flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-[0_8px_28px_var(--setel-shadow)]"><div className={`grid h-10 w-10 place-items-center rounded-xl ${style}`}><Icon size={19} /></div><div><p className="text-2xl font-bold text-slate-950">{value}</p><p className="text-xs font-semibold text-slate-500">{label}</p></div></section>)}
    </div>

    <section className="flex flex-col gap-4 rounded-2xl border border-setel-200 bg-setel-50 p-5 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex items-center gap-4"><div className="grid h-11 w-11 place-items-center rounded-xl bg-setel-700 text-white"><ShieldCheck size={21} /></div><div><h2 className="font-bold text-setel-950">Data-quality score</h2><p className="mt-1 text-sm font-semibold text-setel-800">87% — 20 of 23 records are complete and internally consistent.</p></div></div>
      <button onClick={onImport} className="flex h-10 items-center justify-center gap-2 rounded-xl bg-setel-700 px-4 text-sm font-bold text-white hover:bg-setel-800"><Import size={16} />Import Records</button>
    </section>

    <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_8px_28px_var(--setel-shadow)]">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-200 p-5"><div><h2 className="font-bold text-slate-950">Review queue</h2><p className="mt-1 text-sm text-slate-500">Corrections are applied only after a documented reviewer decision.</p></div><div className="flex flex-wrap gap-2"><label><span className="sr-only">Filter severity</span><select value={severity} onChange={(event) => setSeverity(event.target.value)} className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-semibold text-slate-700"><option value="ALL">All severities</option><option value="CRITICAL">Critical</option><option value="WARNING">Warning</option></select></label><label><span className="sr-only">Filter issue type</span><select value={issueType} onChange={(event) => setIssueType(event.target.value)} className="h-10 max-w-64 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-semibold text-slate-700"><option value="ALL">All issue types</option>{issueTypes.map((type) => <option key={type} value={type}>{type.replaceAll('_', ' ')}</option>)}</select></label></div></div>
      {filtered.length ? <div className="overflow-x-auto"><table className="w-full min-w-[1050px] text-left text-sm"><thead className="bg-slate-50 text-xs text-slate-500"><tr><th className="px-5 py-3 font-bold">Severity</th><th className="px-5 py-3 font-bold">Issue</th><th className="px-5 py-3 font-bold">Source record</th><th className="px-5 py-3 font-bold">Explanation</th><th className="px-5 py-3 font-bold">Suggested action</th><th className="px-5 py-3 font-bold">Status</th><th className="px-5 py-3 font-bold">Actions</th></tr></thead><tbody>{filtered.map((issue) => <tr key={issue.id} className="border-t border-slate-100 align-top hover:bg-slate-50/70"><td className="px-5 py-4"><span className={`rounded-lg px-2 py-1 text-[11px] font-bold ${issue.severity === 'CRITICAL' ? 'bg-error-50 text-error-700' : 'bg-warning-50 text-warning-700'}`}>{issue.severity}</span></td><td className="px-5 py-4 font-bold text-slate-800">{issue.issueType.replaceAll('_', ' ')}</td><td className="px-5 py-4 font-mono text-xs text-slate-600">{issue.sourceRecord}</td><td className="max-w-xs px-5 py-4 text-xs leading-5 text-slate-600"><p>{issue.explanation}</p>{issue.auditNote && <div className="mt-3 rounded-lg bg-success-50 p-2.5 text-success-900"><p className="font-bold">Audit note · {issue.auditNote.resolvedBy}</p><p className="mt-1">{issue.auditNote.note}</p><p className="mt-1 text-[10px] text-success-700">{new Date(issue.auditNote.resolvedAt).toLocaleString('en-MY')}</p></div>}</td><td className="max-w-xs px-5 py-4 text-xs leading-5 text-slate-600">{issue.suggestedAction}</td><td className="px-5 py-4"><span className={`rounded-lg px-2 py-1 text-[11px] font-bold ${statusStyle(issue.status)}`}>{issue.status}</span></td><td className="px-5 py-4"><div className="flex gap-2"><button disabled={issue.status !== 'OPEN'} onClick={() => setSelectedIssue(issue)} className="whitespace-nowrap rounded-lg bg-setel-700 px-3 py-2 text-xs font-bold text-white hover:bg-setel-800 disabled:cursor-not-allowed disabled:bg-slate-300">Mark Resolved</button><button disabled={issue.status !== 'OPEN'} onClick={() => onUpdateIssue(issue.id, 'DISMISSED')} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:text-slate-300">Dismiss</button></div></td></tr>)}</tbody></table></div> : <div className="p-12 text-center"><CheckCircle2 className="mx-auto text-success-600" size={28} /><h3 className="mt-3 font-bold text-slate-900">No issues match these filters</h3><p className="mt-1 text-sm text-slate-500">Change the filters to see the rest of the review queue.</p></div>}
    </section>

    <IssueResolutionModal key={selectedIssue?.id ?? 'closed'} issue={selectedIssue} onClose={() => setSelectedIssue(null)} onApply={(draft) => { onResolveIssue(selectedIssue!, draft); setSelectedIssue(null) }} />
  </div>
}
