import { useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  ArrowRight,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  FileText,
  GitCompareArrows,
  Link2,
  Pause,
  Play,
  RotateCcw,
  UsersRound,
  X,
} from 'lucide-react'
import {
  Background,
  BackgroundVariant,
  Controls,
  Handle,
  MiniMap,
  Position,
  ReactFlow,
  type Edge,
  type Node,
  type NodeProps,
} from '@xyflow/react'
import {
  DEMO_PERIOD,
  getOrganisationAtDate,
  getRoleHistory,
  isOrganisationEventActive,
  organisationEvents,
  people,
  roles,
  type OrganisationEvent,
  type Person,
  type RoleAtDate,
} from '../data'
import { DepartmentReviewBrief } from './DepartmentReviewBrief'

type NavigateTarget = 'roles' | 'people'
type OrgNodeData = {
  role: RoleAtDate
  occupants: Person[]
  confidence: number | null
  isNew: boolean
  isClosing: boolean
}
type OrgNode = Node<OrgNodeData, 'organisationRole'>

const START_MONTH = DEMO_PERIOD.start.slice(0, 7)
const END_MONTH = DEMO_PERIOD.end.slice(0, 7)

function buildMonths(start: string, end: string) {
  const [startYear, startMonth] = start.split('-').map(Number)
  const [endYear, endMonth] = end.split('-').map(Number)
  const result: string[] = []
  let year = startYear
  let month = startMonth
  while (year < endYear || (year === endYear && month <= endMonth)) {
    result.push(`${year}-${String(month).padStart(2, '0')}`)
    month += 1
    if (month === 13) {
      month = 1
      year += 1
    }
  }
  return result
}

const MONTHS = buildMonths(START_MONTH, END_MONTH)

function monthEnd(month: string) {
  const [year, monthNumber] = month.split('-').map(Number)
  return new Date(Date.UTC(year, monthNumber, 0)).toISOString().slice(0, 10)
}

function formatMonth(date: string) {
  return new Intl.DateTimeFormat('en-MY', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${date.slice(0, 7)}-01T00:00:00Z`))
}

function formatShortDate(date: string) {
  return new Intl.DateTimeFormat('en-MY', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`))
}

function eventLabel(event: OrganisationEvent) {
  const labels: Record<OrganisationEvent['eventType'], string> = {
    ROLE_CREATED: 'Role created',
    ROLE_RENAMED: 'Role renamed',
    ROLE_SPLIT: 'Role split',
    ROLE_MERGED: 'Roles merged',
    REPORTING_LINE_CHANGED: 'Reporting line changed',
    HEADCOUNT_CHANGED: 'Headcount changed',
    PERSON_JOINED: 'Person joined',
    PERSON_PROMOTED: 'Person promoted',
    PERSON_TRANSFERRED: 'Person transferred',
    MANAGER_CHANGED: 'Manager changed',
    PERSON_EXITED: 'Person exited',
  }
  return labels[event.eventType]
}

function OrgRoleNode({ data, selected }: NodeProps<OrgNode>) {
  const { role, occupants, confidence, isNew, isClosing } = data
  const vacant = occupants.length === 0
  const hasVacancy = role.vacancyCount > 0
  return <div className={`w-[250px] rounded-2xl border p-4 text-left shadow-[0_10px_28px_rgba(16,42,58,.08)] transition ${selected ? 'border-setel-500 bg-setel-100 ring-4 ring-setel-100' : hasVacancy ? 'border-2 border-dotted border-slate-400 bg-white' : 'border-slate-300 bg-white'}`}>
    <Handle type="target" position={Position.Top} />
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <div className="line-clamp-2 text-sm font-bold leading-5 text-slate-900">{role.titleAtDate}</div>
        <div className="mt-1 truncate text-[11px] font-semibold text-slate-400">{role.department}</div>
      </div>
      {(isNew || isClosing) && <span className={`shrink-0 rounded-lg px-2 py-1 text-[10px] font-bold ${isClosing ? 'bg-slate-100 text-slate-600' : 'bg-setel-100 text-setel-800'}`}>{isClosing ? 'Closing' : 'New'}</span>}
    </div>
    <div className={`mt-4 flex items-center gap-2 rounded-xl px-3 py-2.5 ${vacant ? 'bg-warning-50 text-warning-800' : 'bg-setel-50 text-setel-900'}`}>
      <div className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg text-[10px] font-bold ${vacant ? 'bg-warning-100' : 'bg-setel-100'}`}>{vacant ? 'V' : occupants[0].initials}</div>
      <div className="min-w-0 flex-1 truncate text-xs font-bold">{vacant ? 'Vacant' : occupants.map((person) => person.name).join(', ')}</div>
    </div>
    <div className="mt-3 flex items-center justify-between text-[11px] text-slate-500">
      <span>{role.occupantIds.length} of {role.headcount} filled</span>
      {confidence !== null && confidence < 0.95 && <span className="flex items-center gap-1 font-semibold text-warning-700"><AlertTriangle size={11} />{Math.round(confidence * 100)}% confidence</span>}
    </div>
    <Handle type="source" position={Position.Bottom} />
  </div>
}

const nodeTypes = { organisationRole: OrgRoleNode }

function Metric({ label, value, icon: Icon, tone = 'setel' }: { label: string; value: number; icon: typeof BriefcaseBusiness; tone?: 'setel' | 'amber' | 'slate' }) {
  const colors = tone === 'amber' ? 'bg-warning-50 text-warning-700' : tone === 'slate' ? 'bg-slate-100 text-slate-600' : 'bg-setel-50 text-setel-700'
  return <div className="flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-[0_8px_28px_rgba(17,45,58,.05)]"><div className={`grid h-10 w-10 place-items-center rounded-xl ${colors}`}><Icon size={19} strokeWidth={1.8} /></div><div><div className="text-2xl font-bold tracking-tight text-slate-950">{value}</div><div className="text-xs font-semibold text-slate-500">{label}</div></div></div>
}

function ChangesPanel({ date }: { date: string }) {
  const month = date.slice(0, 7)
  const activeEvents = organisationEvents.filter(isOrganisationEventActive)
  const exactEvents = activeEvents.filter((event) => event.effectiveDate.slice(0, 7) === month)
  const closingRoles = roles.filter((role) => role.closedAt?.slice(0, 7) === month)
  const nearest = [...activeEvents].sort((a, b) => Math.abs(Date.parse(a.effectiveDate) - Date.parse(date)) - Math.abs(Date.parse(b.effectiveDate) - Date.parse(date)))[0]
  const displayedEvents = exactEvents.length ? exactEvents : nearest ? [nearest] : []

  return <aside className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_8px_28px_rgba(17,45,58,.05)]">
    <div className="flex items-center justify-between gap-3"><h3 className="font-bold text-slate-900">Changes at this date</h3><span className="text-xs font-semibold text-slate-400">{exactEvents.length + closingRoles.length} recorded</span></div>
    {!exactEvents.length && !closingRoles.length && <p className="mt-3 rounded-xl bg-slate-50 px-3 py-2 text-xs leading-5 text-slate-500">No changes this month. Showing the nearest recorded event.</p>}
    <div className="mt-4 space-y-4">{displayedEvents.slice(0, 4).map((event) => {
      const person = people.find((item) => item.id === event.personId)
      const role = roles.find((item) => item.id === event.roleId)
      return <div key={event.id} className="flex gap-3"><div className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-setel-500 ring-4 ring-setel-50" /><div><p className="text-sm font-bold text-slate-800">{eventLabel(event)}</p><p className="mt-0.5 text-xs leading-5 text-slate-500">{person?.name ?? role?.title ?? 'Organisation update'}</p><p className="mt-1 text-[11px] font-medium text-slate-400">{formatShortDate(event.effectiveDate)} · {event.source}</p></div></div>
    })}{closingRoles.map((role) => <div key={role.id} className="flex gap-3"><div className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-slate-400 ring-4 ring-slate-100" /><div><p className="text-sm font-bold text-slate-800">Role closed</p><p className="mt-0.5 text-xs text-slate-500">{role.title}</p><p className="mt-1 text-[11px] font-medium text-slate-400">{role.closedAt && formatShortDate(role.closedAt)}</p></div></div>)}</div>
  </aside>
}

function RoleDrawer({ role, date, onClose, onNavigate }: { role: RoleAtDate | null; date: string; onClose: () => void; onNavigate: (target: NavigateTarget, id: string) => void }) {
  if (!role) return null
  const occupants = people.filter((person) => role.occupantIds.includes(person.id))
  const reportsTo = roles.find((item) => item.id === role.parentRoleId)
  const history = getRoleHistory(role.id)
  const currentAssignments = role.assignments
  const confidence = currentAssignments.length ? Math.min(...currentAssignments.map((assignment) => assignment.confidence)) : null
  const sources = [...new Set([
    ...currentAssignments.map((assignment) => assignment.source.replaceAll('_', ' ')),
    ...(history?.events.slice(-2).map((event) => event.source) ?? []),
  ])]

  return <div className="print-hide fixed inset-0 z-40 flex justify-end bg-slate-950/20" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
    <aside className="h-full w-full max-w-md overflow-y-auto bg-white shadow-[-20px_0_55px_rgba(7,27,43,.16)]">
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white/95 px-6 py-5 backdrop-blur"><div><p className="text-xs font-semibold text-setel-700">{formatMonth(date)}</p><h2 className="mt-1 text-lg font-bold text-slate-950">Role details</h2></div><button aria-label="Close role details" title="Close role details" onClick={onClose} className="grid h-9 w-9 place-items-center rounded-xl text-slate-500 hover:bg-slate-100"><X size={19} /></button></div>
      <div className="p-6">
        <h3 className="text-xl font-bold tracking-tight text-slate-950">{role.titleAtDate}</h3><p className="mt-1 text-sm text-slate-500">{role.department}</p>
        <div className="mt-6 grid grid-cols-2 gap-3"><div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-400">Headcount</p><p className="mt-1 text-sm font-bold text-slate-800">{role.occupantIds.length} / {role.headcount}</p></div><div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-400">Confidence</p><p className={`mt-1 text-sm font-bold ${confidence !== null && confidence < 0.95 ? 'text-warning-700' : 'text-slate-800'}`}>{confidence === null ? 'No assignment' : `${Math.round(confidence * 100)}%`}</p></div></div>
        <div className="mt-7"><h4 className="text-sm font-bold text-slate-900">Current occupant</h4>{occupants.length ? <div className="mt-3 space-y-2">{occupants.map((person) => <div key={person.id} className="flex items-center gap-3 rounded-xl border border-slate-200 p-3"><div className="grid h-9 w-9 place-items-center rounded-xl bg-setel-100 text-xs font-bold text-setel-800">{person.initials}</div><div><p className="text-sm font-bold text-slate-800">{person.name}</p><p className="text-xs text-slate-500">{person.email}</p></div></div>)}</div> : <div className="mt-3 rounded-xl border border-warning-200 bg-warning-50 p-3 text-sm font-semibold text-warning-800">Vacant position</div>}</div>
        <div className="mt-7"><h4 className="text-sm font-bold text-slate-900">Reports to</h4><div className="mt-3 flex items-center gap-3 rounded-xl bg-slate-50 p-3"><Link2 size={17} className="text-slate-400" /><span className="text-sm font-semibold text-slate-700">{reportsTo?.title ?? 'Top-level role'}</span></div></div>
        <div className="mt-7"><h4 className="text-sm font-bold text-slate-900">Recent changes</h4><div className="mt-3 space-y-3">{history?.events.slice(-3).reverse().map((event) => <div key={event.id} className="border-l-2 border-setel-100 pl-3"><p className="text-sm font-semibold text-slate-800">{eventLabel(event)}</p><p className="mt-0.5 text-xs leading-5 text-slate-500">{event.notes}</p><p className="mt-1 text-[11px] text-slate-400">{formatShortDate(event.effectiveDate)}</p></div>)}{!history?.events.length && <p className="text-sm text-slate-500">No recorded changes.</p>}</div></div>
        <div className="mt-7"><h4 className="flex items-center gap-2 text-sm font-bold text-slate-900"><FileText size={16} />Evidence source</h4><div className="mt-3 flex flex-wrap gap-2">{sources.map((source) => <span key={source} className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-600">{source}</span>)}</div></div>
        <div className="mt-8 space-y-2"><button onClick={() => onNavigate('roles', role.id)} className="flex min-h-11 w-full items-center justify-between rounded-xl bg-setel-700 px-4 text-sm font-bold text-white hover:bg-setel-800"><span>View Role History</span><ArrowRight size={17} /></button>{occupants.length > 0 && <button onClick={() => onNavigate('people', occupants[0].id)} className="flex min-h-11 w-full items-center justify-between rounded-xl border border-slate-200 px-4 text-sm font-bold text-slate-700 hover:bg-slate-50"><span>View Person Journey</span><ArrowRight size={17} /></button>}</div>
      </div>
    </aside>
  </div>
}

export function TemporalOrganisationMap({ onNavigate, issueCount = 5 }: { onNavigate: (target: NavigateTarget, id?: string) => void; issueCount?: number }) {
  const [selectedDate, setSelectedDate] = useState<string>(DEMO_PERIOD.end)
  const [selectedRoleId, setSelectedRoleId] = useState<string | null>(null)
  const [playing, setPlaying] = useState(false)
  const [compareMode, setCompareMode] = useState(false)
  const selectedMonth = selectedDate.slice(0, 7)
  const monthIndex = MONTHS.indexOf(selectedMonth)
  const snapshot = useMemo(() => getOrganisationAtDate(selectedDate), [selectedDate])
  const eventDates = useMemo(() => [...new Set([
    DEMO_PERIOD.start,
    ...organisationEvents.filter(isOrganisationEventActive).map((event) => event.effectiveDate),
    ...roles.flatMap((role) => role.closedAt ? [role.closedAt] : []),
    DEMO_PERIOD.end,
  ])].filter((date) => date >= DEMO_PERIOD.start && date <= DEMO_PERIOD.end).sort(), [])

  useEffect(() => {
    if (!playing) return
    const timer = window.setInterval(() => {
      setSelectedDate((current) => {
        const next = eventDates.find((date) => date > current)
        if (!next) {
          setPlaying(false)
          return current
        }
        return next
      })
    }, 1200)
    return () => window.clearInterval(timer)
  }, [playing, eventDates])

  const relationshipByRole = useMemo(() => {
    const result = new Map<string, { parentRoleId: string | null; quality: 'verified' | 'inferred' | 'conflicting' }>()
    for (const role of snapshot.roles) {
      const occupantAssignment = role.assignments[role.assignments.length - 1]
      const reportingEvent = organisationEvents
        .filter(isOrganisationEventActive)
        .filter((event) => event.roleId === role.id && event.personId && role.occupantIds.includes(event.personId) && (event.eventType === 'MANAGER_CHANGED' || event.eventType === 'REPORTING_LINE_CHANGED') && event.effectiveDate <= selectedDate)
        .sort((a, b) => a.effectiveDate.localeCompare(b.effectiveDate))
        .at(-1)
      const eventManagerId = typeof reportingEvent?.newValue === 'string' && reportingEvent.newValue.startsWith('person-') ? reportingEvent.newValue : null
      const managerPersonId = eventManagerId ?? occupantAssignment?.managerPersonId
      const managerAssignment = managerPersonId
        ? snapshot.assignments.filter((assignment) => assignment.personId === managerPersonId).sort((a, b) => a.startDate.localeCompare(b.startDate)).at(-1)
        : undefined
      const recordedManagers = new Set(role.assignments.map((assignment) => assignment.managerPersonId).filter(Boolean))
      const quality = recordedManagers.size > 1
        ? 'conflicting'
        : reportingEvent && reportingEvent.confidence < 0.7 || occupantAssignment?.source === 'INFERRED' || (occupantAssignment?.confidence ?? 1) < 0.7
          ? 'inferred'
          : 'verified'
      result.set(role.id, { parentRoleId: managerAssignment?.roleId ?? role.parentRoleId, quality })
    }
    return result
  }, [snapshot, selectedDate])

  const flow = useMemo(() => {
    const rolesByDepth = new Map<number, RoleAtDate[]>()
    const depthOf = (roleId: string, seen = new Set<string>()): number => {
      const parent = relationshipByRole.get(roleId)?.parentRoleId
      if (!parent || seen.has(parent) || !snapshot.roles.some((role) => role.id === parent)) return 0
      seen.add(parent)
      return depthOf(parent, seen) + 1
    }
    for (const role of snapshot.roles) {
      const depth = depthOf(role.id)
      rolesByDepth.set(depth, [...(rolesByDepth.get(depth) ?? []), role])
    }
    const nodes: OrgNode[] = []
    let currentY = 0
    for (const [, depthRoles] of [...rolesByDepth.entries()].sort(([a], [b]) => a - b)) {
      const maxPerRow = 4
      depthRoles.forEach((role, index) => {
        const row = Math.floor(index / maxPerRow)
        const column = index % maxPerRow
        const rowStart = row * maxPerRow
        const rolesInRow = Math.min(maxPerRow, depthRoles.length - rowStart)
        const rowWidth = Math.max(1, rolesInRow - 1) * 275
        const occupants = people.filter((person) => role.occupantIds.includes(person.id))
        const confidence = role.assignments.length ? Math.min(...role.assignments.map((assignment) => assignment.confidence)) : null
        nodes.push({ id: role.id, type: 'organisationRole', position: { x: column * 275 - rowWidth / 2, y: currentY + row * 145 }, selected: selectedRoleId === role.id, data: { role, occupants, confidence, isNew: role.createdAt.slice(0, 7) === selectedMonth, isClosing: role.closedAt?.slice(0, 7) === selectedMonth } })
      })
      currentY += 160 + (Math.ceil(depthRoles.length / maxPerRow) - 1) * 145
    }
    const edges: Edge[] = snapshot.roles.flatMap((role) => {
      const relationship = relationshipByRole.get(role.id)
      const parent = relationship?.parentRoleId
      if (!parent || !snapshot.roles.some((item) => item.id === parent)) return []
      const connected = selectedRoleId === role.id || selectedRoleId === parent
      const quality = relationship?.quality ?? 'verified'
      const stroke = quality === 'conflicting' ? 'var(--setel-conflict-edge)' : quality === 'inferred' ? 'var(--setel-warning-edge)' : 'var(--setel-primary)'
      return [{ id: `${parent}-${role.id}`, source: parent, target: role.id, type: 'smoothstep', animated: false, style: { stroke, strokeWidth: connected ? 3.2 : 2, strokeDasharray: quality === 'inferred' ? '8 6' : undefined }, zIndex: connected ? 2 : 0 }]
    })
    return { nodes, edges }
  }, [snapshot, relationshipByRole, selectedRoleId, selectedMonth])

  const selectedRole = snapshot.roles.find((role) => role.id === selectedRoleId) ?? null
  const jump = (direction: -1 | 1) => {
    setPlaying(false)
    if (direction === -1) {
      const previous = [...eventDates].reverse().find((date) => date < selectedDate)
      if (previous) setSelectedDate(previous)
    } else {
      const next = eventDates.find((date) => date > selectedDate)
      if (next) setSelectedDate(next)
    }
  }

  return <div className="space-y-5">
    <div className="print-hide grid grid-cols-2 gap-3 xl:grid-cols-4"><Metric label="Active Roles" value={snapshot.roles.length} icon={BriefcaseBusiness} /><Metric label="Active People" value={snapshot.people.length} icon={UsersRound} /><Metric label="Vacant Roles" value={snapshot.vacancies.reduce((sum, vacancy) => sum + vacancy.count, 0)} icon={Building2} tone="amber" /><Metric label="Data Issues" value={issueCount} icon={CircleAlert} tone="slate" /></div>

    <div className="print-hide rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_8px_28px_rgba(17,45,58,.05)]">
      <div className="flex flex-wrap items-center justify-between gap-4"><div><p className="text-xs font-semibold text-setel-700">Organisation at</p><h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">{formatMonth(selectedDate)}</h2>{playing && <p role="status" className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-setel-700"><span className="h-1.5 w-1.5 rounded-full bg-setel-500" />Playing event dates</p>}</div><div className="flex flex-wrap items-center gap-2"><button aria-label="Previous event" title="Previous event" onClick={() => jump(-1)} className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 text-slate-600 transition-colors hover:bg-slate-50"><ChevronLeft size={19} /></button><button aria-label={playing ? 'Pause playback' : 'Play event timeline'} title={playing ? 'Pause playback' : 'Play event timeline'} onClick={() => setPlaying(!playing)} className="grid h-10 w-10 place-items-center rounded-xl bg-setel-700 text-white transition-colors hover:bg-setel-800">{playing ? <Pause size={18} /> : <Play size={18} className="ml-0.5" />}</button><button aria-label="Next event" title="Next event" onClick={() => jump(1)} className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 text-slate-600 transition-colors hover:bg-slate-50"><ChevronRight size={19} /></button><button title="Return the map to August 2026" onClick={() => { setPlaying(false); setSelectedDate(DEMO_PERIOD.end) }} className="ml-1 flex h-10 items-center gap-2 rounded-xl border border-slate-200 px-3 text-sm font-bold text-slate-600 transition-colors hover:bg-slate-50"><RotateCcw size={16} />Reset to today</button><button aria-pressed={compareMode} onClick={() => setCompareMode(!compareMode)} className={`ml-1 flex h-10 items-center gap-2 rounded-xl px-3 text-sm font-bold transition-colors ${compareMode ? 'bg-setel-100 text-setel-800' : 'border border-slate-200 text-slate-600 hover:bg-slate-50'}`}><GitCompareArrows size={17} />Department Review</button></div></div>
      <div className="mt-5"><input aria-label="Organisation date" type="range" min={0} max={MONTHS.length - 1} value={monthIndex < 0 ? MONTHS.length - 1 : monthIndex} onChange={(event) => { setPlaying(false); setSelectedDate(monthEnd(MONTHS[Number(event.target.value)])) }} className="h-2 w-full cursor-pointer accent-setel-700" /><div className="mt-2 flex justify-between text-[11px] font-semibold text-slate-400"><span>Jan 2022</span><span>Jan 2023</span><span>Jan 2024</span><span>Jan 2025</span><span>Jan 2026</span><span>Aug 2026</span></div></div>
    </div>

    {compareMode && <DepartmentReviewBrief issueCount={issueCount} onOpenPerson={(personId) => onNavigate('people', personId)} onOpenRole={(roleId) => onNavigate('roles', roleId)} />}

    <div className="print-hide grid grid-cols-1 gap-5 2xl:grid-cols-[minmax(0,1fr)_320px]">
      <div className="relative h-[min(620px,calc(100dvh-330px))] min-h-[390px] overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-50 shadow-[0_8px_28px_var(--setel-shadow)]"><div className="pointer-events-none absolute left-3 top-3 z-10 flex flex-wrap gap-x-4 gap-y-2 rounded-xl border border-slate-200 bg-white/95 px-3 py-2 text-[10px] font-semibold text-slate-600 shadow-sm backdrop-blur"><span className="flex items-center gap-2"><i className="block w-7 border-t-2 border-setel-500" />Verified</span><span className="flex items-center gap-2"><i className="block w-7 border-t-2 border-dashed border-warning-600" />Inferred</span><span className="flex items-center gap-2"><i className="block w-7 border-t-2 border-error-600" />Conflicting</span><span className="flex items-center gap-2"><i className="block h-3 w-5 rounded border-2 border-dotted border-slate-400" />Vacant</span></div><ReactFlow key={selectedDate} nodes={flow.nodes} edges={flow.edges} nodeTypes={nodeTypes} fitView fitViewOptions={{ padding: 0.18 }} minZoom={0.25} maxZoom={1.35} nodesDraggable={false} nodesConnectable={false} onNodeClick={(_, node) => setSelectedRoleId(node.id)} onPaneClick={() => setSelectedRoleId(null)} proOptions={{ hideAttribution: true }}><Background color="var(--setel-grid)" gap={24} size={1} variant={BackgroundVariant.Dots} /><MiniMap nodeColor={(node) => node.id === selectedRoleId ? 'var(--setel-primary)' : 'var(--setel-primary-soft)'} maskColor="rgba(243,246,250,.82)" pannable zoomable /><Controls showInteractive={false} /></ReactFlow></div>
      <ChangesPanel date={selectedDate} />
    </div>
    <RoleDrawer role={selectedRole} date={selectedDate} onClose={() => setSelectedRoleId(null)} onNavigate={(target, id) => { setSelectedRoleId(null); onNavigate(target, id) }} />
  </div>
}
