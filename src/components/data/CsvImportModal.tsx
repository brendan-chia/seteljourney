import { useRef, useState } from 'react'
import { AlertTriangle, Check, Download, FileSpreadsheet, LoaderCircle, Sparkles, UploadCloud, X } from 'lucide-react'
import { filterDuplicateEventRecords, parseAndValidateCsv, type CsvEventRecord, type CsvValidationResult, type ReviewIssue } from '../../data/csvImport'

type Props = {
  open: boolean
  existingEventIds?: string[]
  onClose: () => void
  onImport: (records: CsvEventRecord[], issues: ReviewIssue[]) => void
  onExtractDocument: () => void
}

export function CsvImportModal({ open, existingEventIds = [], onClose, onImport, onExtractDocument }: Props) {
  const fileInput = useRef<HTMLInputElement>(null)
  const [fileName, setFileName] = useState('')
  const [result, setResult] = useState<CsvValidationResult | null>(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState<{ records: number; issues: number } | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [duplicateMessage, setDuplicateMessage] = useState('')

  if (!open) return null

  const loadText = (name: string, text: string) => {
    setFileName(name)
    setError('')
    setSuccess(null)
    setDuplicateMessage('')
    setResult(parseAndValidateCsv(text))
  }

  const loadFile = async (file?: File) => {
    if (!file) return
    if (!file.name.toLowerCase().endsWith('.csv')) {
      setError('Please choose a CSV file.')
      return
    }
    setIsLoading(true)
    try {
      loadText(file.name, await file.text())
    } catch {
      setError('The file could not be read. Please try another CSV.')
    } finally {
      setIsLoading(false)
    }
  }

  const useSample = async () => {
    setIsLoading(true)
    setError('')
    try {
      const response = await fetch('/sample-setel-journey.csv')
      if (!response.ok) throw new Error('Sample unavailable')
      loadText('sample-setel-journey.csv', await response.text())
    } catch {
      setError('The sample file could not be loaded.')
    } finally {
      setIsLoading(false)
    }
  }

  const importRecords = () => {
    if (!result?.importableRows.length) return
    const { uniqueRecords } = filterDuplicateEventRecords(result.importableRows, existingEventIds)
    if (!uniqueRecords.length) {
      setDuplicateMessage('Sample data is already loaded. No duplicate records were imported.')
      return
    }
    const importedIds = new Set(uniqueRecords.map((record) => record.event_id))
    const reviewIssues = result.issues.filter((issue) => issue.severity === 'WARNING' && [...importedIds].some((id) => issue.sourceRecord.includes(id)))
    onImport(uniqueRecords, reviewIssues)
    setSuccess({ records: uniqueRecords.length, issues: reviewIssues.length })
  }

  const close = () => {
    setFileName('')
    setResult(null)
    setError('')
    setSuccess(null)
    setIsLoading(false)
    setDuplicateMessage('')
    onClose()
  }

  return <div className="fixed inset-0 z-40 grid place-items-center bg-slate-950/35 p-4" onMouseDown={(event) => event.target === event.currentTarget && close()}>
    <section role="dialog" aria-modal="true" aria-labelledby="csv-import-title" aria-busy={isLoading} className="max-h-[92dvh] w-full max-w-5xl overflow-y-auto rounded-2xl bg-white shadow-[0_28px_80px_var(--setel-shadow)]">
      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white/95 px-6 py-5 backdrop-blur"><div><h2 id="csv-import-title" className="text-lg font-bold text-slate-950">Import organisational records</h2><p className="mt-1 text-sm text-slate-500">Valid records are imported. Uncertain records are routed to Data Review.</p></div><button aria-label="Close import modal" title="Close import modal" onClick={close} className="grid h-9 w-9 place-items-center rounded-xl text-slate-500 hover:bg-slate-100"><X size={19} /></button></header>
      <div className="space-y-6 p-6">
        {!success && !duplicateMessage && <button onClick={onExtractDocument} className="flex w-full items-center justify-between gap-4 rounded-2xl border border-setel-200 bg-setel-50 p-4 text-left transition hover:bg-setel-100"><span className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-setel-700 text-white"><Sparkles size={19} /></span><span><strong className="block text-sm text-setel-950">Extract from Document</strong><span className="mt-0.5 block text-xs text-setel-700">Use your configured Ollama model to prepare editable event proposals.</span></span></span><span className="text-xs font-bold text-setel-700">Human approval required</span></button>}
        {duplicateMessage ? <div className="rounded-2xl border border-setel-300 bg-setel-50 p-8 text-center"><div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-setel-300 text-setel-950"><Check size={22} /></div><h3 className="mt-4 text-lg font-bold text-setel-950">No new records</h3><p className="mt-2 text-sm font-semibold text-setel-800">{duplicateMessage}</p><button onClick={close} className="mt-6 rounded-xl bg-setel-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-setel-800">Close</button></div> : success ? <div className="rounded-2xl border border-success-200 bg-success-50 p-8 text-center"><div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-setel-700 text-white"><Check size={22} /></div><h3 className="mt-4 text-lg font-bold text-setel-950">Import complete</h3><p className="mt-2 text-sm font-semibold text-success-800">{success.records} records imported · {success.issues} issues require review</p><button onClick={close} className="mt-6 rounded-xl bg-setel-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-setel-800">View Data Review</button></div> : <>
          <input ref={fileInput} type="file" accept=".csv,text/csv" className="hidden" onChange={(event) => loadFile(event.target.files?.[0])} />
          <div onDragOver={(event) => { event.preventDefault(); event.dataTransfer.dropEffect = 'copy' }} onDrop={(event) => { event.preventDefault(); void loadFile(event.dataTransfer.files?.[0]) }} className="grid min-h-44 place-items-center rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 px-6 py-8 text-center"><div><div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-setel-100 text-setel-700">{isLoading ? <LoaderCircle aria-hidden="true" className="animate-spin" size={23} /> : <UploadCloud size={23} />}</div><p role="status" className="mt-4 text-sm font-bold text-slate-800">{isLoading ? 'Reading and validating records…' : fileName || 'Drop your CSV here'}</p><p className="mt-1 text-xs text-slate-500">Use the prescribed 14-column event format.</p><div className="mt-4 flex flex-wrap justify-center gap-2"><button disabled={isLoading} onClick={() => fileInput.current?.click()} className="rounded-xl bg-setel-700 px-4 py-2 text-sm font-bold text-white hover:bg-setel-800 disabled:cursor-wait disabled:opacity-60">Browse file</button><button disabled={isLoading} onClick={() => void useSample()} className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:cursor-wait disabled:opacity-60"><FileSpreadsheet size={16} />Use Sample File</button><a href="/sample-setel-journey.csv" download className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-bold text-slate-500 hover:bg-slate-100"><Download size={16} />Download sample</a></div></div></div>
          {error && <div className="flex gap-3 rounded-xl border border-error-200 bg-error-50 p-4 text-sm text-error-800"><AlertTriangle size={18} className="shrink-0" />{error}</div>}
          {result && <>
            <section><h3 className="font-bold text-slate-900">Validation summary</h3><div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4"><div className="rounded-xl bg-slate-50 p-4"><p className="text-2xl font-bold text-slate-950">{result.rows.length}</p><p className="mt-1 text-xs font-semibold text-slate-500">Rows detected</p></div><div className="rounded-xl bg-setel-50 p-4"><p className="text-2xl font-bold text-setel-800">{result.importableRows.length}</p><p className="mt-1 text-xs font-semibold text-setel-700">Ready to import</p></div><div className="rounded-xl bg-warning-50 p-4"><p className="text-2xl font-bold text-warning-800">{result.issues.filter((issue) => issue.severity === 'WARNING').length}</p><p className="mt-1 text-xs font-semibold text-warning-700">Require review</p></div><div className="rounded-xl bg-error-50 p-4"><p className="text-2xl font-bold text-error-800">{result.blockingRows.length}</p><p className="mt-1 text-xs font-semibold text-error-700">Rows skipped</p></div></div>
              {result.issues.length > 0 && <div className="mt-3 max-h-32 overflow-y-auto rounded-xl border border-slate-200 p-3">{result.issues.slice(0, 8).map((issue) => <div key={issue.id} className="flex items-start gap-2 py-1.5 text-xs"><span className={`mt-0.5 rounded-md px-1.5 py-0.5 font-bold ${issue.severity === 'CRITICAL' ? 'bg-error-50 text-error-700' : 'bg-warning-50 text-warning-700'}`}>{issue.severity}</span><span className="text-slate-600"><strong>{issue.sourceRecord}:</strong> {issue.explanation}</span></div>)}</div>}
            </section>
            <section><div className="flex items-center justify-between"><h3 className="font-bold text-slate-900">CSV preview</h3><span className="text-xs font-semibold text-slate-400">First five rows</span></div><div className="mt-3 overflow-x-auto rounded-xl border border-slate-200"><table className="w-full min-w-[880px] text-left text-xs"><thead className="bg-slate-50 text-slate-500"><tr>{['Event ID', 'Effective date', 'Event type', 'Person', 'Role', 'Department', 'Confidence'].map((heading) => <th key={heading} className="px-4 py-3 font-bold">{heading}</th>)}</tr></thead><tbody>{result.rows.slice(0, 5).map((row, index) => <tr key={`${row.event_id}-${index}`} className="border-t border-slate-100"><td className="px-4 py-3 font-mono text-slate-600">{row.event_id || 'Missing'}</td><td className="px-4 py-3 text-slate-700">{row.effective_date}</td><td className="px-4 py-3 font-semibold text-slate-700">{row.event_type}</td><td className="px-4 py-3 text-slate-700">{row.person_name || 'Not applicable'}</td><td className="px-4 py-3 text-slate-700">{row.role_title}</td><td className="px-4 py-3 text-slate-700">{row.department}</td><td className="px-4 py-3 capitalize text-slate-700">{row.confidence}</td></tr>)}</tbody></table></div></section>
          </>}
        </>}
      </div>
      {!success && !duplicateMessage && <footer className="sticky bottom-0 flex items-center justify-end gap-3 border-t border-slate-200 bg-white/95 px-6 py-4 backdrop-blur"><button onClick={close} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-50">Cancel</button><button disabled={!result?.importableRows.length} onClick={importRecords} className="rounded-xl bg-setel-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-setel-800 disabled:cursor-not-allowed disabled:bg-slate-300">Import {result?.importableRows.length || ''} records</button></footer>}
    </section>
  </div>
}
