import { ArrowRight, BriefcaseBusiness, Check, CircleAlert, GitBranch, History, Import, Network, ShieldCheck, Sparkles, UserRound, UsersRound, Zap } from 'lucide-react'

export function OverviewPresentation({ onExplore, onImport }: { onExplore: () => void; onImport: () => void }) {
  const outcomes = [
    { value: '6', label: 'people traced', icon: UsersRound, tone: 'bg-setel-50 text-setel-700' },
    { value: '9', label: 'roles reconstructed', icon: BriefcaseBusiness, tone: 'bg-setel-100 text-setel-800' },
    { value: '18', label: 'organisational events', icon: History, tone: 'bg-setel-50 text-setel-700' },
    { value: '5', label: 'data issues surfaced', icon: CircleAlert, tone: 'bg-warning-50 text-warning-700' },
  ]
  const changes = [
    { title: 'Aina’s promotion', date: 'September 2023', detail: 'Data Analyst to Senior Data Analyst', icon: Sparkles, tone: 'bg-setel-100 text-setel-800' },
    { title: 'Product Analytics role split', date: 'July 2024', detail: 'Two focused analytics functions created', icon: GitBranch, tone: 'bg-setel-100 text-setel-800' },
    { title: 'Manager reassignment', date: 'March 2025', detail: 'Aina moved from Amir to Farah', icon: UserRound, tone: 'bg-warning-50 text-warning-700' },
    { title: 'EV Charging headcount growth', date: 'June 2026', detail: 'Platform leadership position approved', icon: Zap, tone: 'bg-setel-50 text-setel-700' },
  ]
  const reasons = [
    'Reduce manual reconstruction work',
    'Give employees a transparent growth history',
    'Support organisation reviews with traceable evidence',
    'Surface record gaps before they become decisions',
  ]

  return <div className="space-y-5">
    <section className="grid overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_12px_36px_rgba(17,45,58,.07)] lg:grid-cols-[1.2fr_.8fr]">
      <div className="p-7 lg:p-9"><div className="flex items-center gap-2 text-xs font-bold text-setel-700"><Network size={15} />Product & Technology history</div><h1 className="mt-4 max-w-2xl text-3xl font-bold leading-tight tracking-tight text-slate-950 lg:text-[40px]">See how your organisation arrived here.</h1><p className="mt-4 max-w-2xl text-base leading-7 text-slate-600">Reconstruct roles, reporting lines and people journeys from scattered HR records—with every change traceable to its source.</p><div className="mt-6 flex flex-wrap gap-3"><button onClick={onExplore} className="flex min-h-11 items-center gap-2 rounded-xl bg-setel-700 px-5 text-sm font-bold text-white hover:bg-setel-800">Explore Organisation <ArrowRight size={17} /></button><button onClick={onImport} className="flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 px-5 text-sm font-bold text-slate-700 hover:bg-slate-50"><Import size={17} />Import Records</button></div></div>
      <div className="border-t border-slate-200 bg-setel-50 p-7 lg:border-l lg:border-t-0 lg:p-8"><p className="text-xs font-bold text-slate-500">AINA RAHMAN · RECONSTRUCTED JOURNEY</p><div className="mt-6 space-y-0">{[['Jan 2022', 'Joined', 'Data Analyst'], ['Sep 2023', 'Promoted', 'Senior Data Analyst'], ['Nov 2024', 'Transferred', 'Mobility Intelligence'], ['Aug 2026', 'Today', 'Senior Mobility Analyst']].map(([date, label, role], index, items) => <div key={date} className="grid grid-cols-[72px_20px_1fr] gap-3"><span className="pt-0.5 text-[11px] font-bold text-slate-400">{date}</span><div className="relative flex justify-center"><div className={`mt-1 h-2.5 w-2.5 rounded-full ${index === items.length - 1 ? 'bg-setel-600 ring-4 ring-setel-100' : 'bg-slate-300'}`} />{index < items.length - 1 && <div className="absolute bottom-0 top-3 w-px bg-slate-300" />}</div><div className="pb-5"><p className="text-xs font-bold text-slate-800">{label}</p><p className="mt-0.5 text-xs text-slate-500">{role}</p></div></div>)}</div></div>
    </section>

    <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">{outcomes.map(({ value, label, icon: Icon, tone }) => <div key={label} className="flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_8px_24px_rgba(17,45,58,.045)]"><div className={`grid h-10 w-10 place-items-center rounded-xl ${tone}`}><Icon size={19} /></div><div><p className="text-2xl font-bold text-slate-950">{value}</p><p className="text-xs font-semibold text-slate-500">{label}</p></div></div>)}</section>

    <section className="rounded-2xl border border-setel-200 bg-setel-50 p-6"><div className="flex items-start gap-4"><div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-setel-700 text-white"><GitBranch size={20} /></div><div><h2 className="font-bold text-setel-950">Department Evolution</h2><p className="mt-2 max-w-5xl text-sm leading-6 text-setel-900">Between January 2022 and August 2026, Product & Technology added four roles, split one analytics function, promoted two employees and created a new Mobility Intelligence team.</p></div></div></section>

    <section><div className="mb-3 flex items-center justify-between"><h2 className="font-bold text-slate-950">Recent Change</h2><span className="text-xs font-semibold text-slate-400">Traceable to source records</span></div><div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">{changes.map(({ title, date, detail, icon: Icon, tone }) => <article key={title} className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_8px_24px_rgba(17,45,58,.045)]"><div className={`grid h-9 w-9 place-items-center rounded-xl ${tone}`}><Icon size={17} /></div><p className="mt-4 text-sm font-bold text-slate-900">{title}</p><p className="mt-1 text-xs font-semibold text-slate-400">{date}</p><p className="mt-2 text-xs leading-5 text-slate-500">{detail}</p></article>)}</div></section>

    <section className="grid overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_8px_28px_var(--setel-shadow)] lg:grid-cols-[1fr_auto]"><div className="p-6"><div className="flex items-center gap-3"><ShieldCheck className="text-setel-700" size={21} /><h2 className="font-bold text-slate-950">Why it matters</h2></div><div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2">{reasons.map((reason) => <div key={reason} className="flex items-center gap-3 text-sm text-slate-600"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-setel-50 text-setel-700"><Check size={14} /></span>{reason}</div>)}</div></div><div className="flex min-w-72 flex-col justify-center bg-[var(--setel-nav)] p-6 text-white"><p className="text-sm font-bold">Ready to explore the timeline?</p><p className="mt-1 text-xs leading-5 text-slate-300">Move through every recorded organisation change.</p><button onClick={onExplore} className="mt-5 flex min-h-11 items-center justify-between rounded-xl bg-setel-300 px-4 text-sm font-bold text-setel-950 hover:bg-setel-200"><span>Launch Time Machine</span><ArrowRight size={17} /></button></div></section>
  </div>
}
