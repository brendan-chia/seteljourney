import { useMemo, useState } from 'react'
import { ArrowRight, BriefcaseBusiness, Building2, CalendarDays, GitBranch, Search, UserRound, UsersRound } from 'lucide-react'
import { DEMO_PERIOD, assignments, getOrganisationAtDate, getPeopleOccupyingRole, getRoleHistory, people, roles, type OrganisationEvent } from '../../data'
import { ConfidenceBadge, EvidenceDrawer, displayEventValue, eventLabel, formatEventDate } from './EvidenceDrawer'

type Props = {
  selectedRoleId: string
  onSelectRole: (roleId: string) => void
  onOpenPerson: (personId: string) => void
}

function roleStatus(roleId: string, closedAt: string | null, occupantCount: number) {
  if (closedAt && closedAt <= DEMO_PERIOD.end) return { label: 'Closed', style: 'bg-slate-100 text-slate-600' }
  if (occupantCount === 0) return { label: 'Vacant', style: 'bg-warning-50 text-warning-700' }
  return { label: 'Active', style: 'bg-setel-50 text-setel-700' }
}

export function RoleHistoryScreen({ selectedRoleId, onSelectRole, onOpenPerson }: Props) {
  const [query, setQuery] = useState('')
  const [evidenceEvent, setEvidenceEvent] = useState<OrganisationEvent | null>(null)
  const selected = roles.find((role) => role.id === selectedRoleId) ?? roles[0]
  const history = getRoleHistory(selected.id)
  const currentSnapshot = useMemo(() => getOrganisationAtDate(DEMO_PERIOD.end), [])
  const currentRole = currentSnapshot.roles.find((role) => role.id === selected.id)
  const currentOccupants = getPeopleOccupyingRole(selected.id, DEMO_PERIOD.end)
  const status = roleStatus(selected.id, selected.closedAt, currentOccupants.length)
  const reportingRole = currentSnapshot.roles.find((role) => role.id === currentRole?.parentRoleId) ?? roles.find((role) => role.id === selected.parentRoleId)
  const previousTitles = history?.events.filter((event) => event.eventType === 'ROLE_RENAMED' && typeof event.previousValue === 'string').map((event) => String(event.previousValue)) ?? []
  const matchingRoles = roles.filter((role) => `${role.title} ${role.department}`.toLowerCase().includes(query.toLowerCase()))
  const roleAssignments = assignments.filter((assignment) => assignment.roleId === selected.id).sort((a, b) => a.startDate.localeCompare(b.startDate))

  return <div className="grid grid-cols-1 gap-5 xl:grid-cols-[280px_minmax(0,1fr)]">
    <aside className="self-start rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_8px_28px_rgba(17,45,58,.05)] xl:sticky xl:top-28">
      <div className="relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Search roles" placeholder="Search roles" className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm placeholder:text-slate-400" /></div>
      <div className="mt-3 max-h-[540px] space-y-1 overflow-y-auto">{matchingRoles.map((role) => <button key={role.id} onClick={() => onSelectRole(role.id)} className={`flex w-full items-center gap-3 rounded-xl p-3 text-left transition ${selected.id === role.id ? 'bg-setel-50 ring-1 ring-inset ring-setel-200' : 'hover:bg-slate-50'}`}><div className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${selected.id === role.id ? 'bg-setel-700 text-white' : 'bg-slate-100 text-slate-500'}`}><BriefcaseBusiness size={17} /></div><div className="min-w-0"><p className="line-clamp-2 text-sm font-bold leading-5 text-slate-800">{role.title}</p><p className="mt-0.5 truncate text-[11px] text-slate-400">{role.department}</p></div></button>)}</div>
    </aside>

    <div className="min-w-0 space-y-5">
      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_8px_28px_rgba(17,45,58,.05)]"><div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between"><div><div className="flex items-center gap-3"><div className="grid h-12 w-12 place-items-center rounded-2xl bg-setel-100 text-setel-800"><BriefcaseBusiness size={22} /></div><div><h2 className="text-xl font-bold text-slate-950">{selected.title}</h2><p className="mt-1 text-sm text-slate-500">{selected.department}</p></div></div><div className="mt-4 flex flex-wrap gap-2"><span className={`rounded-lg px-2.5 py-1 text-xs font-bold ${status.style}`}>{status.label}</span>{previousTitles.map((title) => <span key={title} className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">Previously: {title}</span>)}</div></div><div className="grid grid-cols-2 gap-x-8 gap-y-4 text-sm md:grid-cols-3"><div><p className="text-xs text-slate-400">Reports to</p><p className="mt-1 font-bold text-slate-800">{reportingRole?.title ?? 'Top-level role'}</p></div><div><p className="text-xs text-slate-400">Headcount</p><p className="mt-1 font-bold text-slate-800">{currentRole?.headcount ?? selected.headcount}</p></div><div><p className="text-xs text-slate-400">Current occupant</p><p className="mt-1 font-bold text-slate-800">{currentOccupants.map((person) => person.name).join(', ') || 'Vacant'}</p></div><div><p className="text-xs text-slate-400">Created</p><p className="mt-1 font-bold text-slate-800">{formatEventDate(selected.createdAt)}</p></div><div><p className="text-xs text-slate-400">Recorded events</p><p className="mt-1 font-bold text-slate-800">{history?.events.length ?? 0}</p></div></div></div></section>

      <div className="grid grid-cols-1 gap-5 2xl:grid-cols-[minmax(0,1fr)_360px]">
        <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_8px_28px_rgba(17,45,58,.05)]"><div className="flex items-center justify-between"><div><h2 className="font-bold text-slate-950">Role-event timeline</h2><p className="mt-1 text-sm text-slate-500">Structural and people changes linked to this role.</p></div><GitBranch size={19} className="text-setel-700" /></div>
          {history?.events.length ? <div className="mt-6 space-y-0">{history.events.map((event, index) => <article key={event.id} className="relative grid grid-cols-[28px_minmax(0,1fr)] gap-4 pb-7 last:pb-0"><div className="relative flex justify-center"><div className="mt-1.5 h-3 w-3 rounded-full bg-setel-600 ring-4 ring-setel-50" />{index < history.events.length - 1 && <div className="absolute bottom-0 top-5 w-px bg-slate-200" />}</div><div><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-sm font-bold text-slate-900">{eventLabel(event)}</p><p className="mt-1 text-xs font-semibold text-slate-400">{formatEventDate(event.effectiveDate)}</p></div><ConfidenceBadge confidence={event.confidence} /></div><div className="mt-3 grid grid-cols-1 gap-2 rounded-xl bg-slate-50 p-3 text-xs sm:grid-cols-[1fr_auto_1fr]"><div><span className="text-slate-400">Previous</span><p className="mt-1 font-semibold text-slate-700">{displayEventValue(event.previousValue)}</p></div><ArrowRight size={14} className="hidden self-center text-slate-400 sm:block" /><div><span className="text-slate-400">New</span><p className="mt-1 font-semibold text-slate-700">{displayEventValue(event.newValue)}</p></div></div><p className="mt-3 text-xs leading-5 text-slate-500">{event.notes}</p><button onClick={() => setEvidenceEvent(event)} className="mt-3 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">View evidence</button></div></article>)}</div> : <div className="mt-6 rounded-xl bg-slate-50 px-5 py-10 text-center text-sm text-slate-500">No role events are recorded yet.</div>}
        </section>

        <section className="self-start rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_8px_28px_rgba(17,45,58,.05)]"><div className="flex items-center justify-between"><div><h2 className="font-bold text-slate-950">Occupant history</h2><p className="mt-1 text-sm text-slate-500">People who held this role.</p></div><UsersRound size={19} className="text-slate-400" /></div>{roleAssignments.length ? <div className="mt-5 space-y-3">{roleAssignments.map((assignment) => {
          const person = people.find((item) => item.id === assignment.personId)
          if (!person) return null
          return <button key={assignment.id} onClick={() => onOpenPerson(person.id)} className="w-full rounded-xl border border-slate-200 p-4 text-left transition hover:border-setel-200 hover:bg-setel-50/40"><div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-setel-100 text-xs font-bold text-setel-800">{person.initials}</div><div><p className="text-sm font-bold text-slate-800">{person.name}</p><p className="mt-0.5 text-xs text-slate-500">{formatEventDate(assignment.startDate)} - {assignment.endDate ? formatEventDate(assignment.endDate) : 'Present'}</p></div></div><div className="mt-3 flex items-center justify-between"><span className="text-[11px] font-semibold text-slate-400">{assignment.source.replaceAll('_', ' ')}</span><span className="flex items-center gap-1 text-xs font-bold text-setel-700">View journey <ArrowRight size={13} /></span></div></button>
        })}</div> : <div className="mt-5 rounded-xl border border-warning-200 bg-warning-50 p-5 text-center"><Building2 className="mx-auto text-warning-700" size={21} /><p className="mt-2 text-sm font-bold text-warning-900">No occupant recorded</p><p className="mt-1 text-xs text-warning-700">This role is vacant or lacks assignment data.</p></div>}</section>
      </div>
    </div>
    <EvidenceDrawer event={evidenceEvent} onClose={() => setEvidenceEvent(null)} />
  </div>
}
