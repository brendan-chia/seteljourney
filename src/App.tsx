import { useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  Check,
  ChevronDown,
  CircleAlert,
  Clock3,
  Download,
  FileCheck2,
  FileClock,
  FileSpreadsheet,
  GitBranch,
  History,
  Import,
  LayoutDashboard,
  Menu,
  Network,
  PanelLeftClose,
  RotateCcw,
  Search,
  Sparkles,
  UploadCloud,
  UserRound,
  UsersRound,
  X,
  type LucideIcon,
} from 'lucide-react'
import Papa from 'papaparse'
import { TemporalOrganisationMap } from './components/TemporalOrganisationMap'
import { PeopleJourneyScreen } from './components/history/PeopleJourneyScreen'
import { RoleHistoryScreen } from './components/history/RoleHistoryScreen'
import { CsvImportModal } from './components/data/CsvImportModal'
import { DataReviewScreen } from './components/data/DataReviewScreen'
import { DocumentExtractionModal } from './components/data/DocumentExtractionModal'
import { OverviewPresentation } from './components/OverviewPresentation'
import { createDemoReviewIssues, type CsvEventRecord, type ReviewIssue, type ReviewStatus } from './data/csvImport'
import { applyIssueResolution, resetAIExtractionData, resetDemoData, validateRecords, type ResolutionDraft } from './data'

type PageId = 'overview' | 'organisation' | 'people' | 'roles' | 'review'
type Tone = 'setel' | 'slate' | 'amber' | 'red'

type Person = {
  id: string
  name: string
  initials: string
  role: string
  team: string
  manager: string
  tenure: string
  startDate: string
  status: 'Active' | 'Transitioning'
  color: string
}

type ImportedRecord = Record<string, string>

const people: Person[] = [
  { id: '1', name: 'Nadia Farouk', initials: 'NF', role: 'VP, Product & Technology', team: 'Leadership', manager: 'Group CEO', tenure: '4y 7m', startDate: 'Jan 2022', status: 'Active', color: 'bg-setel-100 text-setel-800' },
  { id: '2', name: 'Jian Wei Lim', initials: 'JL', role: 'Head of Product', team: 'Product', manager: 'Nadia Farouk', tenure: '3y 2m', startDate: 'Jun 2023', status: 'Active', color: 'bg-setel-100 text-setel-800' },
  { id: '3', name: 'Aisha Rahman', initials: 'AR', role: 'Principal Product Manager', team: 'Mobility', manager: 'Jian Wei Lim', tenure: '2y 9m', startDate: 'Nov 2023', status: 'Transitioning', color: 'bg-setel-200 text-setel-900' },
  { id: '4', name: 'Marcus Teoh', initials: 'MT', role: 'Head of Engineering', team: 'Engineering', manager: 'Nadia Farouk', tenure: '5y 1m', startDate: 'Jul 2021', status: 'Active', color: 'bg-warning-100 text-warning-800' },
  { id: '5', name: 'Farah Iqbal', initials: 'FI', role: 'Engineering Manager', team: 'Payments', manager: 'Marcus Teoh', tenure: '3y 8m', startDate: 'Dec 2022', status: 'Active', color: 'bg-setel-50 text-setel-800' },
  { id: '6', name: 'Daniel Tan', initials: 'DT', role: 'Staff Software Engineer', team: 'Platform', manager: 'Marcus Teoh', tenure: '2y 4m', startDate: 'Apr 2024', status: 'Active', color: 'bg-setel-300 text-setel-950' },
]

const navItems: { id: PageId; label: string; icon: LucideIcon }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'organisation', label: 'Organisation Map', icon: Network },
  { id: 'people', label: 'People Journey', icon: UsersRound },
  { id: 'roles', label: 'Role History', icon: History },
  { id: 'review', label: 'Data Review', icon: FileCheck2 },
]

const pageMeta: Record<PageId, { title: string; description: string }> = {
  overview: { title: 'Good morning, Nadia', description: 'Here is how Product & Technology has evolved.' },
  organisation: { title: 'Organisation Map', description: 'Explore reporting lines, teams and current role ownership.' },
  people: { title: 'People Journey', description: 'Follow how people moved through roles and teams over time.' },
  roles: { title: 'Role History', description: 'See how critical roles formed, changed and transferred.' },
  review: { title: 'Data Review', description: 'Resolve record gaps before they affect the organisational story.' },
}

function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(' ')
}

function Card({ children, className = '', onClick }: { children: React.ReactNode; className?: string; onClick?: () => void }) {
  return <section onClick={onClick} className={cn('rounded-2xl border border-slate-200/80 bg-white shadow-[0_8px_28px_rgba(17,45,58,0.055)]', onClick && 'cursor-pointer transition hover:-translate-y-0.5 hover:border-setel-200 hover:shadow-[0_12px_32px_rgba(17,45,58,0.09)] active:translate-y-0', className)}>{children}</section>
}

function Button({ children, variant = 'primary', icon: Icon, className = '', onClick, type = 'button' }: { children: React.ReactNode; variant?: 'primary' | 'secondary' | 'ghost'; icon?: LucideIcon; className?: string; onClick?: () => void; type?: 'button' | 'submit' }) {
  const styles = variant === 'primary'
    ? 'bg-setel-700 text-white hover:bg-setel-800 shadow-sm'
    : variant === 'secondary'
      ? 'border border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
      : 'text-slate-600 hover:bg-slate-100'
  return <button type={type} onClick={onClick} className={cn('inline-flex min-h-10 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 text-sm font-semibold transition active:translate-y-px', styles, className)}>{Icon && <Icon size={17} strokeWidth={1.8} />}{children}</button>
}

function Badge({ children, tone = 'slate' }: { children: React.ReactNode; tone?: Tone }) {
  const tones: Record<Tone, string> = {
    setel: 'bg-setel-100 text-setel-800 ring-setel-200',
    slate: 'bg-slate-100 text-slate-600 ring-slate-200',
    amber: 'bg-warning-50 text-warning-700 ring-warning-200',
    red: 'bg-error-50 text-error-700 ring-error-200',
  }
  return <span className={cn('inline-flex items-center rounded-lg px-2.5 py-1 text-xs font-semibold ring-1 ring-inset', tones[tone])}>{children}</span>
}

function Avatar({ person, size = 'md' }: { person: Person; size?: 'sm' | 'md' | 'lg' }) {
  const sizes = { sm: 'h-8 w-8 text-[11px]', md: 'h-10 w-10 text-xs', lg: 'h-14 w-14 text-sm' }
  return <div aria-label={person.name} className={cn('grid shrink-0 place-items-center rounded-xl font-bold ring-1 ring-inset ring-black/5', sizes[size], person.color)}>{person.initials}</div>
}

function Tabs({ items, active, onChange }: { items: string[]; active: string; onChange: (value: string) => void }) {
  return <div className="flex gap-1 rounded-xl bg-slate-100 p-1" role="tablist">{items.map((item) => <button role="tab" aria-selected={active === item} key={item} onClick={() => onChange(item)} className={cn('rounded-lg px-3 py-2 text-sm font-semibold transition', active === item ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800')}>{item}</button>)}</div>
}

function MetricCard({ label, value, delta, icon: Icon, tone = 'setel' }: { label: string; value: string; delta: string; icon: LucideIcon; tone?: Tone }) {
  const iconTone = tone === 'setel' ? 'bg-setel-100 text-setel-800' : tone === 'amber' ? 'bg-warning-50 text-warning-700' : 'bg-setel-50 text-setel-700'
  return <Card className="p-5">
    <div className="flex items-start justify-between"><div className={cn('grid h-10 w-10 place-items-center rounded-xl', iconTone)}><Icon size={20} strokeWidth={1.8} /></div><span className="text-xs font-medium text-slate-400">{delta}</span></div>
    <div className="mt-5 text-3xl font-bold tracking-tight text-slate-900">{value}</div>
    <div className="mt-1 text-sm font-medium text-slate-500">{label}</div>
  </Card>
}

function EmptyState({ title, body, action }: { title: string; body: string; action?: React.ReactNode }) {
  return <div className="grid min-h-64 place-items-center px-6 py-12 text-center"><div><div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-500"><FileSpreadsheet size={22} strokeWidth={1.7} /></div><h3 className="mt-4 font-bold text-slate-800">{title}</h3><p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">{body}</p>{action && <div className="mt-5">{action}</div>}</div></div>
}

function Warning({ children }: { children: React.ReactNode }) {
  return <div className="flex gap-3 rounded-xl border border-warning-200 bg-warning-50 px-4 py-3 text-sm text-warning-900"><AlertTriangle className="mt-0.5 shrink-0" size={18} strokeWidth={1.8} /><div>{children}</div></div>
}

function SideDrawer({ open, title, children, onClose }: { open: boolean; title: string; children: React.ReactNode; onClose: () => void }) {
  if (!open) return null
  return <div className="fixed inset-0 z-40 flex justify-end bg-slate-950/25" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
    <aside className="h-full w-full max-w-md overflow-y-auto bg-white shadow-[-20px_0_55px_rgba(7,27,43,.16)]">
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white/95 px-6 py-5 backdrop-blur"><h2 className="text-lg font-bold text-slate-900">{title}</h2><button aria-label="Close drawer" title="Close drawer" onClick={onClose} className="grid h-9 w-9 place-items-center rounded-xl text-slate-500 hover:bg-slate-100"><X size={19} /></button></div>
      <div className="p-6">{children}</div>
    </aside>
  </div>
}

function SectionTitle({ title, action }: { title: string; action?: React.ReactNode }) {
  return <div className="mb-4 flex items-center justify-between gap-4"><h2 className="text-base font-bold text-slate-900">{title}</h2>{action}</div>
}

function Overview({ setPage, onSelectPerson }: { setPage: (id: PageId) => void; onSelectPerson: (person: Person) => void }) {
  const activity = [
    { icon: GitBranch, title: 'Aisha moved to Mobility', detail: 'Senior PM to Principal PM', time: '2 days ago', tone: 'bg-setel-100 text-setel-800' },
    { icon: BriefcaseBusiness, title: 'Staff Engineer role created', detail: 'Platform Engineering', time: '6 days ago', tone: 'bg-setel-50 text-setel-700' },
    { icon: FileCheck2, title: 'March records reconciled', detail: '18 updates accepted', time: '1 week ago', tone: 'bg-setel-50 text-setel-700' },
  ]
  return <div className="space-y-6">
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
      <MetricCard label="Active people" value="128" delta="+6 this quarter" icon={UsersRound} />
      <MetricCard label="Current roles" value="42" delta="3 newly formed" icon={BriefcaseBusiness} tone="setel" />
      <MetricCard label="Recorded moves" value="37" delta="Last 12 months" icon={GitBranch} />
      <MetricCard label="Records to review" value="8" delta="2 high priority" icon={CircleAlert} tone="amber" />
    </div>

    <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.45fr_.9fr]">
      <Card className="overflow-hidden">
        <div className="border-b border-slate-100 p-5"><SectionTitle title="How the organisation changed" action={<button onClick={() => setPage('roles')} className="flex items-center gap-1 text-sm font-semibold text-setel-700 hover:text-setel-900">View role history <ArrowRight size={15} /></button>} /><p className="text-sm text-slate-500">Role creation and movement across the past five quarters.</p></div>
        <div className="p-5">
          <div className="flex h-52 items-end gap-3 border-b border-slate-200 pb-1" aria-label="Organisational change bar chart">
            {[44, 62, 52, 78, 67, 96, 84, 118, 104, 142, 125, 158].map((height, index) => <div key={index} className="group relative flex h-full flex-1 items-end"><div style={{ height }} className={cn('w-full rounded-t-md transition group-hover:bg-setel-600', index > 8 ? 'bg-setel-500' : 'bg-setel-100')}><span className="pointer-events-none absolute -top-6 left-1/2 hidden -translate-x-1/2 rounded-md bg-slate-900 px-2 py-1 text-[10px] text-white group-hover:block">{Math.round(height / 8)} changes</span></div></div>)}
          </div>
          <div className="mt-3 flex justify-between text-xs font-medium text-slate-400"><span>Q4 2023</span><span>Q3 2024</span><span>Q2 2025</span><span>Q3 2026</span></div>
        </div>
      </Card>

      <Card className="p-5">
        <SectionTitle title="Recent activity" action={<button onClick={() => setPage('review')} className="text-sm font-semibold text-setel-700 hover:text-setel-900">Review all</button>} />
        <div className="space-y-1">{activity.map(({ icon: Icon, title, detail, time, tone }) => <div key={title} className="flex gap-3 rounded-xl p-3 transition hover:bg-slate-50"><div className={cn('grid h-9 w-9 shrink-0 place-items-center rounded-xl', tone)}><Icon size={17} strokeWidth={1.8} /></div><div className="min-w-0 flex-1"><p className="text-sm font-semibold text-slate-800">{title}</p><p className="mt-0.5 text-xs text-slate-500">{detail}</p></div><span className="whitespace-nowrap text-[11px] text-slate-400">{time}</span></div>)}</div>
      </Card>
    </div>

    <Card className="p-5">
      <SectionTitle title="People in motion" action={<button onClick={() => setPage('people')} className="flex items-center gap-1 text-sm font-semibold text-setel-700 hover:text-setel-900">Explore journeys <ArrowRight size={15} /></button>} />
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">{people.slice(1, 5).map((person) => <button key={person.id} onClick={() => onSelectPerson(person)} className="flex items-center gap-3 rounded-xl border border-slate-100 p-3 text-left transition hover:border-setel-200 hover:bg-setel-50/40"><Avatar person={person} /><div className="min-w-0 flex-1"><p className="truncate text-sm font-bold text-slate-800">{person.name}</p><p className="truncate text-xs text-slate-500">{person.role}</p></div><Badge tone={person.status === 'Active' ? 'setel' : 'amber'}>{person.status}</Badge></button>)}</div>
    </Card>
  </div>
}

function OrganisationMap({ onNavigate, issueCount }: { onNavigate: (page: PageId, id?: string) => void; issueCount: number }) {
  return <TemporalOrganisationMap onNavigate={onNavigate} issueCount={issueCount} />
}

function PeopleJourney({ onSelectPerson }: { onSelectPerson: (person: Person) => void }) {
  const [query, setQuery] = useState('')
  const filtered = people.filter((person) => `${person.name} ${person.role} ${person.team}`.toLowerCase().includes(query.toLowerCase()))
  return <div className="space-y-5">
    <Card className="p-4"><div className="flex flex-wrap gap-3"><div className="relative min-w-64 flex-1"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={17} /><input value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Search people" placeholder="Search name, role or team" className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3 text-sm placeholder:text-slate-400" /></div><Button variant="secondary" icon={CalendarDays}>All time</Button><Button variant="secondary" icon={Building2}>All teams</Button></div></Card>
    {filtered.length === 0 ? <Card><EmptyState title="No journeys found" body="Try a different name, role or team." /></Card> : <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">{filtered.map((person, index) => <Card key={person.id} onClick={() => onSelectPerson(person)} className="p-5"><div className="flex items-start gap-4"><Avatar person={person} size="lg" /><div className="min-w-0 flex-1"><div className="flex items-center justify-between gap-2"><h3 className="truncate font-bold text-slate-900">{person.name}</h3><Badge tone={person.status === 'Active' ? 'setel' : 'amber'}>{person.status}</Badge></div><p className="mt-1 text-sm text-slate-500">{person.role}</p><div className="mt-4 flex items-center gap-2 text-xs text-slate-500"><span className="rounded-lg bg-slate-100 px-2 py-1">{person.team}</span><span>{person.tenure} tenure</span></div></div></div><div className="mt-5 flex items-center gap-3"><div className="h-2 w-2 rounded-full bg-slate-300" /><div className="h-px flex-1 bg-slate-200" /><div className="grid h-7 w-7 place-items-center rounded-lg bg-setel-100 text-setel-700"><Check size={14} /></div><div className="h-px flex-1 bg-setel-200" /><div className="h-2 w-2 rounded-full bg-setel-500" /></div><div className="mt-2 flex justify-between text-[11px] text-slate-400"><span>{index % 2 ? 'Joined Engineering' : 'Joined Product'}</span><span>Role changed</span><span>Current</span></div></Card>)}</div>}
  </div>
}

function RoleHistory({ onSelectPerson }: { onSelectPerson: (person: Person) => void }) {
  const [tab, setTab] = useState('Active roles')
  const roles = [
    { title: 'Principal Product Manager', team: 'Mobility', owner: people[2], since: 'May 2026', previous: 'Senior Product Manager', changes: 3 },
    { title: 'Staff Software Engineer', team: 'Platform', owner: people[5], since: 'February 2026', previous: 'Newly created role', changes: 1 },
    { title: 'Engineering Manager', team: 'Payments', owner: people[4], since: 'September 2024', previous: 'Tech Lead, Payments', changes: 4 },
    { title: 'Head of Product', team: 'Product', owner: people[1], since: 'June 2023', previous: 'Director of Product', changes: 2 },
  ]
  return <div className="space-y-5"><div className="flex flex-wrap items-center justify-between gap-3"><Tabs items={['Active roles', 'Changed', 'Archived']} active={tab} onChange={setTab} /><div className="text-sm text-slate-500">42 roles across 8 teams</div></div>
    {tab === 'Archived' ? <Card><EmptyState title="No archived roles" body="Archived roles appear here once a role is retired from the organisation." /></Card> : <div className="space-y-3">{roles.slice(0, tab === 'Changed' ? 3 : 4).map((role) => <Card key={role.title} className="p-5"><div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.25fr_1fr_1fr_auto] lg:items-center"><div><div className="flex items-center gap-2"><h3 className="font-bold text-slate-900">{role.title}</h3>{role.previous === 'Newly created role' && <Badge tone="setel">New</Badge>}</div><p className="mt-1 text-sm text-slate-500">{role.team}</p></div><button onClick={() => onSelectPerson(role.owner)} className="flex items-center gap-3 rounded-xl p-2 text-left hover:bg-slate-50"><Avatar person={role.owner} size="sm" /><div><p className="text-sm font-semibold text-slate-800">{role.owner.name}</p><p className="text-xs text-slate-400">Current owner</p></div></button><div><p className="text-xs font-semibold text-slate-400">EVOLVED FROM</p><p className="mt-1 text-sm text-slate-700">{role.previous}</p></div><div className="flex items-center gap-2"><Badge>{role.changes} changes</Badge><button className="grid h-9 w-9 place-items-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700"><ArrowRight size={17} /></button></div></div></Card>)}</div>}
  </div>
}

function DataReview({ records, onImport }: { records: ImportedRecord[]; onImport: () => void }) {
  const [tab, setTab] = useState('Needs review')
  const issues = [
    { title: 'Overlapping role dates', subject: 'Aisha Rahman', detail: 'Two active roles overlap by 14 days', level: 'High', icon: CalendarDays },
    { title: 'Missing manager', subject: 'Growth Analyst', detail: 'No reporting line after March 2026', level: 'High', icon: UserRound },
    { title: 'Unmatched role name', subject: 'Sr. SWE, Platform', detail: 'May match Staff Software Engineer', level: 'Medium', icon: BriefcaseBusiness },
    { title: 'End date not recorded', subject: 'Product Operations Lead', detail: 'Role appears inactive in later records', level: 'Medium', icon: Clock3 },
  ]
  return <div className="space-y-5">
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_auto]"><Warning><strong>8 records need attention.</strong> Resolve the two high-priority conflicts first to keep journey timelines accurate.</Warning><Button icon={Import} onClick={onImport}>Import more records</Button></div>
    <div className="flex flex-wrap items-center justify-between gap-3"><Tabs items={['Needs review', 'Imported records', 'Resolved']} active={tab} onChange={setTab} /><Button variant="secondary" icon={Download}>Export review</Button></div>
    {tab === 'Needs review' && <Card className="overflow-hidden"><div className="grid grid-cols-[1fr_auto] border-b border-slate-100 bg-slate-50 px-5 py-3 text-xs font-semibold text-slate-500"><span>Record issue</span><span>Priority</span></div><div>{issues.map(({ title, subject, detail, level, icon: Icon }) => <button key={title} className="grid w-full grid-cols-[1fr_auto] items-center gap-4 border-b border-slate-100 px-5 py-4 text-left last:border-b-0 hover:bg-slate-50"><div className="flex items-center gap-4"><div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-warning-50 text-warning-700"><Icon size={19} strokeWidth={1.8} /></div><div><p className="text-sm font-bold text-slate-800">{title}</p><p className="mt-1 text-xs text-slate-500"><span className="font-semibold text-slate-600">{subject}</span> - {detail}</p></div></div><Badge tone={level === 'High' ? 'red' : 'amber'}>{level}</Badge></button>)}</div></Card>}
    {tab === 'Imported records' && (records.length ? <Card className="overflow-auto"><table className="w-full min-w-[680px] text-left text-sm"><thead className="bg-slate-50 text-xs text-slate-500"><tr>{Object.keys(records[0]).map((key) => <th key={key} className="px-5 py-3 font-semibold capitalize">{key}</th>)}</tr></thead><tbody>{records.slice(0, 20).map((record, index) => <tr key={index} className="border-t border-slate-100 hover:bg-slate-50">{Object.keys(records[0]).map((key) => <td key={key} className="px-5 py-3 text-slate-700">{record[key] || <span className="text-warning-600">Missing</span>}</td>)}</tr>)}</tbody></table></Card> : <Card><EmptyState title="No imported records yet" body="Import a CSV file to inspect its records here." action={<Button icon={Import} onClick={onImport}>Import records</Button>} /></Card>)}
    {tab === 'Resolved' && <Card><EmptyState title="Nothing resolved yet" body="Reviewed conflicts move here with an audit trail." /></Card>}
  </div>
}

function PersonDrawer({ person, onClose }: { person: Person | null; onClose: () => void }) {
  if (!person) return null
  return <SideDrawer open={Boolean(person)} title="People journey" onClose={onClose}><div className="flex items-center gap-4"><Avatar person={person} size="lg" /><div><h3 className="text-lg font-bold text-slate-900">{person.name}</h3><p className="text-sm text-slate-500">{person.role}</p></div></div><div className="mt-6 grid grid-cols-2 gap-3"><div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-400">Team</p><p className="mt-1 text-sm font-semibold text-slate-800">{person.team}</p></div><div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-400">Tenure</p><p className="mt-1 text-sm font-semibold text-slate-800">{person.tenure}</p></div></div><h4 className="mt-8 font-bold text-slate-900">Journey</h4><div className="mt-4 border-l-2 border-setel-100 pl-5"><div className="relative pb-7 before:absolute before:-left-[27px] before:top-1 before:h-3 before:w-3 before:rounded-full before:bg-setel-600 before:ring-4 before:ring-setel-50"><p className="text-sm font-bold text-slate-800">{person.role}</p><p className="mt-1 text-xs text-slate-500">{person.startDate} to present</p></div><div className="relative pb-7 before:absolute before:-left-[27px] before:top-1 before:h-3 before:w-3 before:rounded-full before:bg-slate-300 before:ring-4 before:ring-slate-50"><p className="text-sm font-bold text-slate-800">Previous role</p><p className="mt-1 text-xs text-slate-500">Role history reconstructed from demo records</p></div></div><Warning>One transition date was inferred from the nearest available monthly record.</Warning></SideDrawer>
}

function ImportDrawer({ open, onClose, onImported }: { open: boolean; onClose: () => void; onImported: (records: ImportedRecord[]) => void }) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [fileName, setFileName] = useState('')
  const [preview, setPreview] = useState<ImportedRecord[]>([])
  const [error, setError] = useState('')
  const handleFile = (file?: File) => {
    if (!file) return
    setFileName(file.name); setError('')
    Papa.parse<ImportedRecord>(file, { header: true, skipEmptyLines: true, complete: (result) => { if (result.errors.length) setError(result.errors[0].message); setPreview(result.data) }, error: (parseError) => setError(parseError.message) })
  }
  const finish = () => { if (!preview.length) return; onImported(preview); setPreview([]); setFileName(''); onClose() }
  return <SideDrawer open={open} title="Import records" onClose={onClose}><p className="text-sm leading-6 text-slate-500">Upload a CSV export from your HR records. Data stays in this browser session.</p><input ref={fileRef} type="file" accept=".csv,text/csv" className="hidden" onChange={(event) => handleFile(event.target.files?.[0])} /><button onClick={() => fileRef.current?.click()} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); handleFile(event.dataTransfer.files?.[0]) }} className="mt-6 grid w-full place-items-center rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 px-5 py-10 text-center transition hover:border-setel-300 hover:bg-setel-50/40"><div className="grid h-12 w-12 place-items-center rounded-2xl bg-setel-100 text-setel-700"><UploadCloud size={23} /></div><span className="mt-4 text-sm font-bold text-slate-800">{fileName || 'Choose or drop a CSV file'}</span><span className="mt-1 text-xs text-slate-500">Maximum 10 MB</span></button>{error && <div className="mt-4"><Warning>{error}</Warning></div>}<div className="mt-6"><h4 className="text-sm font-bold text-slate-800">Expected columns</h4><div className="mt-3 flex flex-wrap gap-2">{['name', 'role', 'team', 'manager', 'startDate', 'status'].map((column) => <Badge key={column}>{column}</Badge>)}</div></div>{preview.length > 0 && <div className="mt-6 rounded-xl border border-setel-200 bg-setel-50 p-4"><div className="flex items-center gap-3"><div className="grid h-9 w-9 place-items-center rounded-xl bg-setel-700 text-white"><Check size={18} /></div><div><p className="text-sm font-bold text-setel-900">Ready to import</p><p className="text-xs text-setel-700">{preview.length} records detected</p></div></div></div>}<Button className="mt-8 w-full" onClick={finish}>Add {preview.length || ''} records</Button></SideDrawer>
}

function App() {
  const initialParams = new URLSearchParams(window.location.search)
  const requestedPage = initialParams.get('view') as PageId | null
  const [page, setPage] = useState<PageId>(requestedPage && navItems.some((item) => item.id === requestedPage) ? requestedPage : 'organisation')
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [importOpen, setImportOpen] = useState(false)
  const [extractionOpen, setExtractionOpen] = useState(false)
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false)
  const [demoResetKey, setDemoResetKey] = useState(0)
  const [department, setDepartment] = useState('Product & Technology')
  const [selectedPerson, setSelectedPerson] = useState<Person | null>(null)
  const [selectedPersonId, setSelectedPersonId] = useState(initialParams.get('person') ?? 'person-aina-rahman')
  const [selectedRoleId, setSelectedRoleId] = useState(initialParams.get('role') ?? 'role-product-data-analyst')
  const [records, setRecords] = useState<CsvEventRecord[]>([])
  const [reviewIssues, setReviewIssues] = useState<ReviewIssue[]>(() => createDemoReviewIssues())
  const [toast, setToast] = useState<string | null>(null)
  const meta = pageMeta[page]
  const openIssueCount = reviewIssues.filter((issue) => issue.status === 'OPEN').length

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 4200)
    return () => window.clearTimeout(timer)
  }, [toast])

  const resetDemo = () => {
    resetDemoData()
    resetAIExtractionData()
    setRecords([])
    setReviewIssues(createDemoReviewIssues())
    setDepartment('Product & Technology')
    setSelectedPerson(null)
    setSelectedPersonId('person-aina-rahman')
    setSelectedRoleId('role-product-data-analyst')
    setImportOpen(false)
    setExtractionOpen(false)
    setMobileNavOpen(false)
    setResetConfirmOpen(false)
    setToast(null)
    setPage('organisation')
    setDemoResetKey((current) => current + 1)
  }

  const resolveIssue = (issue: ReviewIssue, draft: ResolutionDraft) => {
    const result = applyIssueResolution(issue, draft, records)
    setRecords(result.records)
    setReviewIssues((current) => current.map((item) => item.id === issue.id ? { ...item, status: result.status, auditNote: result.auditNote } : item))
    validateRecords()
    setDemoResetKey((current) => current + 1)
    setToast(result.message)
  }

  const updateIssueStatus = (issueId: string, status: ReviewStatus) => {
    setReviewIssues((current) => current.map((issue) => issue.id === issueId ? {
      ...issue,
      status,
      auditNote: status === 'DISMISSED' ? {
        resolvedBy: 'Demo HR Reviewer',
        resolvedAt: new Date().toISOString(),
        note: 'Dismissed after review without changing the source record.',
        changes: ['No underlying record was changed.'],
      } : issue.auditNote,
    } : issue))
    setToast(status === 'DISMISSED' ? 'Issue dismissed with an audit note.' : 'Issue status updated.')
  }

  useEffect(() => {
    const url = new URL(window.location.href)
    url.searchParams.set('view', page)
    url.searchParams.set('person', selectedPersonId)
    url.searchParams.set('role', selectedRoleId)
    window.history.replaceState({}, '', url)
  }, [page, selectedPersonId, selectedRoleId])

  const content = useMemo(() => {
    if (page === 'overview') return <OverviewPresentation onExplore={() => setPage('organisation')} onImport={() => setImportOpen(true)} />
    if (page === 'organisation') return <OrganisationMap key={demoResetKey} onNavigate={(target, id) => { if (target === 'people' && id) setSelectedPersonId(id); if (target === 'roles' && id) setSelectedRoleId(id); setPage(target) }} issueCount={openIssueCount} />
    if (page === 'people') return <PeopleJourneyScreen key={demoResetKey} selectedPersonId={selectedPersonId} onSelectPerson={setSelectedPersonId} onOpenRole={(roleId) => { setSelectedRoleId(roleId); setPage('roles') }} />
    if (page === 'roles') return <RoleHistoryScreen key={demoResetKey} selectedRoleId={selectedRoleId} onSelectRole={setSelectedRoleId} onOpenPerson={(personId) => { setSelectedPersonId(personId); setPage('people') }} />
    return <DataReviewScreen key={demoResetKey} issues={reviewIssues} onImport={() => setImportOpen(true)} onResolveIssue={resolveIssue} onUpdateIssue={updateIssueStatus} />
  }, [demoResetKey, openIssueCount, page, records, reviewIssues, selectedPersonId, selectedRoleId])

  return <div className="min-h-[100dvh] bg-[var(--setel-canvas)] text-slate-800">
    <aside className={cn('app-sidebar fixed inset-y-0 left-0 z-30 hidden flex-col bg-[var(--setel-nav)] text-slate-200 transition-[width] duration-200 lg:flex', sidebarOpen ? 'w-64' : 'w-20')}>
      <div className="flex h-20 items-center gap-3 border-b border-white/10 px-5"><div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-setel-400 text-setel-950"><GitBranch size={21} strokeWidth={2.2} /></div>{sidebarOpen && <div className="min-w-0"><div className="truncate font-bold tracking-tight text-white">Setel Journey</div><div className="truncate text-[11px] text-slate-300">Organisation intelligence</div></div>}</div>
      <nav aria-label="Primary navigation" className="flex-1 space-y-1 p-3">{navItems.map(({ id, label, icon: Icon }) => <button key={id} aria-label={label} title={!sidebarOpen ? label : undefined} onClick={() => setPage(id)} className={cn('flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition-colors', page === id ? 'bg-setel-500 text-setel-950 shadow-[inset_0_1px_0_rgba(255,255,255,.35)]' : 'text-slate-300 hover:bg-white/[.08] hover:text-white')}><Icon size={19} strokeWidth={1.8} /><span className={cn(!sidebarOpen && 'hidden')}>{label}</span>{id === 'review' && sidebarOpen && <span className="ml-auto rounded-md bg-warning-400 px-1.5 py-0.5 text-[10px] font-bold text-warning-900">{openIssueCount}</span>}</button>)}</nav>
      <div className="border-t border-white/10 p-3"><button aria-label="Reset demo" title={!sidebarOpen ? 'Reset Demo' : undefined} onClick={() => setResetConfirmOpen(true)} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-300 transition-colors hover:bg-white/[.08] hover:text-white"><RotateCcw size={18} /><span className={cn(!sidebarOpen && 'hidden')}>Reset Demo</span></button><button aria-label={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'} title={!sidebarOpen ? 'Expand sidebar' : undefined} onClick={() => setSidebarOpen(!sidebarOpen)} className="mt-1 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-300 transition-colors hover:bg-white/[.08] hover:text-white"><PanelLeftClose size={19} className={cn(!sidebarOpen && 'rotate-180')} /><span className={cn(!sidebarOpen && 'hidden')}>Collapse sidebar</span></button></div>
    </aside>

    <div className={cn('app-shell transition-[padding] duration-200', sidebarOpen ? 'lg:pl-64' : 'lg:pl-20')}>
      <header className="app-header sticky top-0 z-20 flex min-h-20 items-center justify-between gap-4 border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur md:px-7">
        <div className="flex items-center gap-3 lg:hidden"><button aria-label="Open navigation" title="Open navigation" onClick={() => setMobileNavOpen(true)} className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200"><Menu size={19} /></button><span className="hidden font-bold text-slate-900 sm:inline">Setel Journey</span></div>
        <div className="hidden items-center gap-2 lg:flex"><Building2 size={17} className="text-setel-700" /><select value={department} onChange={(event) => setDepartment(event.target.value)} aria-label="Department" className="rounded-lg bg-transparent pr-2 text-sm font-semibold text-slate-700"><option>Product & Technology</option><option>Operations</option><option>Commercial</option></select></div>
        <div className="flex items-center gap-3"><Badge tone="setel"><Sparkles className="mr-1" size={12} />Demo Data</Badge><Button icon={Import} onClick={() => setImportOpen(true)}>Import Records</Button></div>
      </header>

      <main className="app-main mx-auto max-w-[1500px] px-4 py-7 md:px-7 md:py-8">{page !== 'overview' && <div className="print-hide mb-7"><h1 className="text-2xl font-bold tracking-tight text-slate-950 md:text-[28px]">{meta.title}</h1><p className="mt-1.5 text-sm text-slate-500">{meta.description}</p></div>}{content}</main>
    </div>
    {mobileNavOpen && <div className="fixed inset-0 z-40 bg-slate-950/30 lg:hidden" onMouseDown={(event) => event.target === event.currentTarget && setMobileNavOpen(false)}><aside className="flex h-full w-72 flex-col bg-[var(--setel-nav)] p-3 shadow-2xl"><div className="flex h-16 items-center justify-between px-2"><div className="flex items-center gap-3"><div className="grid h-9 w-9 place-items-center rounded-xl bg-setel-400 text-setel-950"><GitBranch size={19} /></div><span className="font-bold text-white">Setel Journey</span></div><button aria-label="Close navigation" title="Close navigation" onClick={() => setMobileNavOpen(false)} className="grid h-9 w-9 place-items-center rounded-xl text-slate-300 hover:bg-white/10 hover:text-white"><X size={19} /></button></div><nav aria-label="Mobile navigation" className="mt-3 flex-1 space-y-1">{navItems.map(({ id, label, icon: Icon }) => <button key={id} aria-label={label} onClick={() => { setPage(id); setMobileNavOpen(false) }} className={cn('flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold', page === id ? 'bg-setel-500 text-setel-950' : 'text-slate-300 hover:bg-white/[.08] hover:text-white')}><Icon size={19} /><span>{label}</span>{id === 'review' && <span className="ml-auto rounded-md bg-warning-400 px-1.5 py-0.5 text-[10px] font-bold text-warning-900">{openIssueCount}</span>}</button>)}</nav><button onClick={() => { setMobileNavOpen(false); setResetConfirmOpen(true) }} className="flex items-center gap-3 rounded-xl border-t border-white/10 px-3 py-4 text-sm font-semibold text-slate-300 hover:bg-white/[.08] hover:text-white"><RotateCcw size={18} />Reset Demo</button></aside></div>}
    <PersonDrawer person={selectedPerson} onClose={() => setSelectedPerson(null)} />
    <CsvImportModal open={importOpen} existingEventIds={records.map((record) => record.event_id)} onClose={() => setImportOpen(false)} onExtractDocument={() => { setImportOpen(false); setExtractionOpen(true) }} onImport={(newRecords, newIssues) => { const batch = Date.now(); setRecords((current) => [...current, ...newRecords]); setReviewIssues((current) => [...current, ...newIssues.map((issue, index) => ({ ...issue, id: `${issue.id}-${batch}-${index}` }))]); setPage('review') }} />
    <DocumentExtractionModal open={extractionOpen} onClose={() => setExtractionOpen(false)} onHistoryChanged={(message, issues) => { validateRecords(); setReviewIssues((current) => [...current, ...issues]); setDemoResetKey((current) => current + 1); setToast(message) }} />
    {resetConfirmOpen && <div role="presentation" className="fixed inset-0 z-[70] grid place-items-center bg-setel-950/55 p-4 backdrop-blur-[2px]" onMouseDown={(event) => event.target === event.currentTarget && setResetConfirmOpen(false)}><section role="dialog" aria-modal="true" aria-labelledby="reset-demo-title" className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"><div className="flex items-start gap-4"><div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-setel-100 text-setel-700"><RotateCcw size={20} /></div><div className="min-w-0"><h2 id="reset-demo-title" className="text-lg font-bold text-slate-950">Reset the demo?</h2><p className="mt-2 text-sm leading-6 text-slate-600">This restores the original Product &amp; Technology sample and returns to August 2026.{records.length > 0 ? ` It will also discard ${records.length} imported record${records.length === 1 ? '' : 's'}.` : ''}</p></div></div><div className="mt-6 flex justify-end gap-3"><Button variant="secondary" onClick={() => setResetConfirmOpen(false)}>Cancel</Button><Button icon={RotateCcw} onClick={resetDemo}>Reset Demo</Button></div></section></div>}
    {toast && <div role="status" className="fixed bottom-5 right-5 z-[90] flex max-w-sm items-start gap-3 rounded-xl border border-success-200 bg-white px-4 py-3 text-sm font-semibold text-success-900 shadow-xl"><Check className="mt-0.5 shrink-0 text-success-700" size={18} /><span>{toast}</span><button aria-label="Dismiss notification" title="Dismiss notification" onClick={() => setToast(null)} className="ml-1 text-success-700 hover:text-success-950"><X size={16} /></button></div>}
  </div>
}

export default App
