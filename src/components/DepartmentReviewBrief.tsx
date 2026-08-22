import { useMemo, useState } from 'react'
import { ArrowRight, BriefcaseBusiness, FileText, GitBranch, Printer, UserRound, UsersRound } from 'lucide-react'
import {
  DEMO_PERIOD,
  assignments,
  getOrganisationAtDate,
  isOrganisationEventActive,
  organisationEvents,
  people,
  roles,
  type OrganisationEvent,
  type Role,
} from '../data'
import { EvidenceDrawer, displayEventValue, eventLabel, formatEventDate } from './history/EvidenceDrawer'

type Props = {
  issueCount: number
  onOpenPerson: (personId: string) => void
  onOpenRole: (roleId: string) => void
}

type ReviewChange = {
  id: string
  date: string
  title: string
  description: string
  source: string
  event?: OrganisationEvent
  role?: Role
}

const structuralTypes = new Set(['ROLE_CREATED', 'ROLE_RENAMED', 'ROLE_SPLIT', 'ROLE_MERGED'])

function monthEnd(month: string) {
  const [year, monthNumber] = month.split('-').map(Number)
  return new Date(Date.UTC(year, monthNumber, 0)).toISOString().slice(0, 10)
}

function eventRoleIds(event: OrganisationEvent) {
  const ids = event.roleId ? [event.roleId] : []
  if (event.newValue && typeof event.newValue === 'object' && !Array.isArray(event.newValue)) {
    Object.values(event.newValue).forEach((value) => {
      if (Array.isArray(value)) value.forEach((item) => {
        if (typeof item === 'string' && roles.some((role) => role.id === item)) ids.push(item)
      })
    })
  }
  return [...new Set(ids)]
}

function describeEvent(event: OrganisationEvent) {
  const person = people.find((item) => item.id === event.personId)
  const role = roles.find((item) => item.id === event.roleId)
  if (event.eventType === 'ROLE_CREATED') return `${role?.title ?? 'A role'} was created in ${role?.department ?? 'the department'}.`
  if (event.eventType === 'ROLE_RENAMED') return `${displayEventValue(event.previousValue)} became ${displayEventValue(event.newValue)} while retaining the same role record.`
  if (event.eventType === 'ROLE_SPLIT') return `${displayEventValue(event.previousValue)} split into ${displayEventValue(event.newValue)}.`
  if (event.eventType === 'ROLE_MERGED') return `${displayEventValue(event.previousValue)} merged into ${displayEventValue(event.newValue)}.`
  if (event.eventType === 'PERSON_PROMOTED') return `${person?.name ?? 'An employee'} moved from ${displayEventValue(event.previousValue)} to ${displayEventValue(event.newValue)}.`
  if (event.eventType === 'PERSON_TRANSFERRED') return `${person?.name ?? 'An employee'} transferred from ${displayEventValue(event.previousValue)} to ${displayEventValue(event.newValue)}.`
  if (event.eventType === 'MANAGER_CHANGED' || event.eventType === 'REPORTING_LINE_CHANGED') return `${person?.name ?? 'An employee'} changed reporting line from ${displayEventValue(event.previousValue)} to ${displayEventValue(event.newValue)}.`
  if (event.eventType === 'HEADCOUNT_CHANGED') return `${role?.title ?? 'Role'} headcount changed from ${displayEventValue(event.previousValue)} to ${displayEventValue(event.newValue)}.`
  if (event.eventType === 'PERSON_JOINED') return `${person?.name ?? 'An employee'} joined as ${role?.title ?? displayEventValue(event.newValue)}.`
  if (event.eventType === 'PERSON_EXITED') return `${person?.name ?? 'An employee'} exited, affecting ${role?.title ?? 'their role'}.`
  return event.notes
}

export function DepartmentReviewBrief({ issueCount, onOpenPerson, onOpenRole }: Props) {
  const [department, setDepartment] = useState('Product & Technology')
  const [startMonth, setStartMonth] = useState(DEMO_PERIOD.start.slice(0, 7))
  const [endMonth, setEndMonth] = useState(DEMO_PERIOD.end.slice(0, 7))
  const [evidenceEvent, setEvidenceEvent] = useState<OrganisationEvent | null>(null)
  const departments = ['Product & Technology', ...new Set(roles.map((role) => role.department).filter((item) => item !== 'Product & Technology'))]

  const review = useMemo(() => {
    const rawStart = `${startMonth}-01`
    const rawEnd = monthEnd(endMonth)
    const startDate = rawStart <= rawEnd ? rawStart : `${endMonth}-01`
    const endDate = rawStart <= rawEnd ? rawEnd : monthEnd(startMonth)
    const inDepartment = (role: Role) => department === 'Product & Technology' || role.department === department
    const departmentRoles = roles.filter(inDepartment)
    const departmentRoleIds = new Set(departmentRoles.map((role) => role.id))
    const departmentPersonIds = new Set(assignments.filter((assignment) => departmentRoleIds.has(assignment.roleId)).map((assignment) => assignment.personId))
    const events = organisationEvents
      .filter(isOrganisationEventActive)
      .filter((event) => event.effectiveDate >= startDate && event.effectiveDate <= endDate)
      .filter((event) => department === 'Product & Technology' || Boolean(event.roleId && departmentRoleIds.has(event.roleId)) || Boolean(event.personId && departmentPersonIds.has(event.personId)) || eventRoleIds(event).some((roleId) => departmentRoleIds.has(roleId)))
      .sort((a, b) => a.effectiveDate.localeCompare(b.effectiveDate) || a.id.localeCompare(b.id))
    const closedRoles = departmentRoles.filter((role) => role.closedAt && role.closedAt >= startDate && role.closedAt <= endDate)
    const startSnapshot = getOrganisationAtDate(startDate)
    const endSnapshot = getOrganisationAtDate(endDate)
    const snapshotRoles = (snapshot: ReturnType<typeof getOrganisationAtDate>) => snapshot.roles.filter((role) => department === 'Product & Technology' || role.department === department)
    const startRoles = snapshotRoles(startSnapshot)
    const endRoles = snapshotRoles(endSnapshot)
    const startVacancies = new Map(startRoles.map((role) => [role.id, role.vacancyCount]))
    const endVacancies = new Map(endRoles.map((role) => [role.id, role.vacancyCount]))
    let vacanciesCreated = 0
    let vacanciesFilled = 0
    for (const roleId of new Set([...startVacancies.keys(), ...endVacancies.keys()])) {
      const delta = (endVacancies.get(roleId) ?? 0) - (startVacancies.get(roleId) ?? 0)
      if (delta > 0) vacanciesCreated += delta
      if (delta < 0) vacanciesFilled += Math.abs(delta)
    }
    const roleHeadcount = (items: typeof startRoles) => items.reduce((total, role) => total + role.headcount, 0)
    const affectedPersonIds = new Set(events.flatMap((event) => event.personId ? [event.personId] : []))
    const affectedRoleIds = new Set(events.flatMap(eventRoleIds))
    for (const assignment of assignments) {
      if (affectedRoleIds.has(assignment.roleId)) affectedPersonIds.add(assignment.personId)
    }
    const changes: ReviewChange[] = [
      ...events.map((event) => ({ id: event.id, date: event.effectiveDate, title: eventLabel(event), description: describeEvent(event), source: event.source, event })),
      ...closedRoles.map((role) => ({ id: `closed-${role.id}`, date: role.closedAt!, title: 'Role closed', description: `${role.title} closed in ${role.department}.`, source: 'Role lifecycle record', role })),
    ].sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id))
    const structuralImpacts = changes.filter((change) => change.role || (change.event && structuralTypes.has(change.event.eventType))).map((change) => {
      const roleIds = change.role ? [change.role.id] : eventRoleIds(change.event!)
      const impactedPeople = people.filter((person) => assignments.some((assignment) => assignment.personId === person.id && roleIds.includes(assignment.roleId)))
      return { change, impactedRoles: roles.filter((role) => roleIds.includes(role.id)), impactedPeople }
    })
    const sources = [...new Set(changes.map((change) => change.source))]
    return {
      startDate,
      endDate,
      events,
      changes,
      closedRoles,
      structuralImpacts,
      sources,
      affectedPeople: people.filter((person) => affectedPersonIds.has(person.id)),
      affectedRoles: roles.filter((role) => affectedRoleIds.has(role.id)),
      headcountChange: roleHeadcount(endRoles) - roleHeadcount(startRoles),
      vacanciesCreated,
      vacanciesFilled,
    }
  }, [department, startMonth, endMonth])

  const summary = [
    ['Created', review.events.filter((event) => event.eventType === 'ROLE_CREATED').length],
    ['Renamed', review.events.filter((event) => event.eventType === 'ROLE_RENAMED').length],
    ['Split', review.events.filter((event) => event.eventType === 'ROLE_SPLIT').length],
    ['Merged', review.events.filter((event) => event.eventType === 'ROLE_MERGED').length],
    ['Closed', review.closedRoles.length],
    ['Reporting lines', review.events.filter((event) => event.eventType === 'REPORTING_LINE_CHANGED' || event.eventType === 'MANAGER_CHANGED').length],
    ['Promoted', review.events.filter((event) => event.eventType === 'PERSON_PROMOTED').length],
    ['Transferred', review.events.filter((event) => event.eventType === 'PERSON_TRANSFERRED').length],
    ['Headcount', review.headcountChange],
    ['Vacancies created', review.vacanciesCreated],
    ['Vacancies filled', review.vacanciesFilled],
    ['Unresolved issues', issueCount],
  ] as const

  return <section className="print-review rounded-2xl border border-setel-200 bg-white shadow-[0_10px_32px_var(--setel-shadow)]">
    <div className="border-b border-setel-100 bg-setel-50/60 p-5">
      <div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[0.14em] text-setel-700">Department Review Brief</p><h2 className="mt-1 text-xl font-bold text-slate-950">{department}: {formatEventDate(review.startDate)} → {formatEventDate(review.endDate)}</h2><p className="mt-1 text-sm text-slate-500">Calculated from active organisational events and role records.</p></div><button onClick={() => window.print()} className="print-hide flex h-10 items-center gap-2 rounded-xl bg-setel-700 px-4 text-sm font-bold text-white hover:bg-setel-800"><Printer size={16} />Print Review</button></div>
      <div className="print-hide mt-5 grid gap-3 md:grid-cols-3"><label><span className="mb-1.5 block text-xs font-bold text-slate-600">Department</span><select value={department} onChange={(event) => setDepartment(event.target.value)} className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-800">{departments.map((item) => <option key={item}>{item}</option>)}</select></label><label><span className="mb-1.5 block text-xs font-bold text-slate-600">Start date</span><input type="month" min={DEMO_PERIOD.start.slice(0, 7)} max={DEMO_PERIOD.end.slice(0, 7)} value={startMonth} onChange={(event) => setStartMonth(event.target.value)} className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-800" /></label><label><span className="mb-1.5 block text-xs font-bold text-slate-600">End date</span><input type="month" min={DEMO_PERIOD.start.slice(0, 7)} max={DEMO_PERIOD.end.slice(0, 7)} value={endMonth} onChange={(event) => setEndMonth(event.target.value)} className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-800" /></label></div>
    </div>

    <div className="space-y-6 p-5">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">{summary.map(([label, value]) => <div key={label} className="rounded-xl border border-slate-200 bg-slate-50 p-3"><p className={`text-xl font-bold ${label === 'Unresolved issues' && value > 0 ? 'text-warning-700' : 'text-slate-950'}`}>{label === 'Headcount' && value > 0 ? `+${value}` : value}</p><p className="mt-1 text-[11px] font-semibold text-slate-500">{label}</p></div>)}</div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(280px,.7fr)]">
        <div><div className="mb-3 flex items-center gap-2"><GitBranch size={18} className="text-setel-700" /><h3 className="font-bold text-slate-950">What changed?</h3><span className="ml-auto text-xs font-semibold text-slate-400">{review.changes.length} changes</span></div>{review.changes.length ? <div className="space-y-2">{review.changes.map((change) => <article key={change.id} role="button" tabIndex={0} onClick={() => change.event ? setEvidenceEvent(change.event) : change.role && onOpenRole(change.role.id)} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') change.event ? setEvidenceEvent(change.event) : change.role && onOpenRole(change.role.id) }} className="group grid cursor-pointer grid-cols-[90px_1fr_auto] gap-3 rounded-xl border border-slate-200 p-3 transition-colors hover:border-setel-300 hover:bg-setel-50/40"><time className="text-[11px] font-bold text-slate-400">{formatEventDate(change.date)}</time><div className="min-w-0"><p className="text-sm font-bold text-slate-900">{change.title}</p><p className="mt-1 text-xs leading-5 text-slate-600">{change.description}</p><p className="mt-1 truncate text-[11px] text-slate-400">{change.source}</p></div><div className="print-hide flex items-center gap-1">{change.event?.personId && <button aria-label="Open person journey" title="Open person journey" onClick={(event) => { event.stopPropagation(); onOpenPerson(change.event!.personId!) }} className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-white hover:text-setel-700"><UserRound size={15} /></button>}{(change.event?.roleId || change.role) && <button aria-label="Open role history" title="Open role history" onClick={(event) => { event.stopPropagation(); onOpenRole(change.event?.roleId ?? change.role!.id) }} className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-white hover:text-setel-700"><BriefcaseBusiness size={15} /></button>}<ArrowRight size={15} className="text-slate-300 group-hover:text-setel-700" /></div></article>)}</div> : <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">No recorded changes match this department and date range.</div>}</div>

        <aside className="space-y-5"><div className="rounded-xl border border-slate-200 p-4"><h3 className="flex items-center gap-2 text-sm font-bold text-slate-900"><UsersRound size={17} className="text-setel-700" />Affected people</h3><div className="mt-3 flex flex-wrap gap-2">{review.affectedPeople.length ? review.affectedPeople.map((person) => <button key={person.id} onClick={() => onOpenPerson(person.id)} className="print-static rounded-lg bg-setel-50 px-2.5 py-1.5 text-xs font-bold text-setel-800 hover:bg-setel-100">{person.name}</button>) : <span className="text-xs text-slate-500">No people affected.</span>}</div></div><div className="rounded-xl border border-slate-200 p-4"><h3 className="flex items-center gap-2 text-sm font-bold text-slate-900"><BriefcaseBusiness size={17} className="text-setel-700" />Affected roles</h3><div className="mt-3 flex flex-wrap gap-2">{review.affectedRoles.length ? review.affectedRoles.map((role) => <button key={role.id} onClick={() => onOpenRole(role.id)} className="print-static rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-setel-50 hover:text-setel-800">{role.title}</button>) : <span className="text-xs text-slate-500">No roles affected.</span>}</div></div><div className="rounded-xl border border-slate-200 p-4"><h3 className="flex items-center gap-2 text-sm font-bold text-slate-900"><FileText size={17} className="text-setel-700" />Supporting evidence</h3><div className="mt-3 space-y-2">{review.sources.map((source) => { const sourceEvent = review.events.find((event) => event.source === source); return <button key={source} onClick={() => sourceEvent && setEvidenceEvent(sourceEvent)} className="print-static block w-full truncate rounded-lg bg-slate-50 px-3 py-2 text-left text-xs font-semibold text-slate-600 hover:bg-setel-50 hover:text-setel-800">{source}</button> })}</div></div></aside>
      </div>

      <div><h3 className="font-bold text-slate-950">Organisational Impact</h3><p className="mt-1 text-sm text-slate-500">People and roles connected to each structural change.</p><div className="mt-3 grid gap-3 lg:grid-cols-2">{review.structuralImpacts.map(({ change, impactedRoles, impactedPeople }) => <article key={`impact-${change.id}`} className="rounded-xl border border-slate-200 p-4"><p className="text-xs font-bold text-setel-700">{formatEventDate(change.date)} · {change.title}</p><p className="mt-2 text-sm text-slate-700">{change.description}</p><div className="mt-3 flex flex-wrap gap-2">{impactedRoles.map((role) => <button key={role.id} onClick={() => onOpenRole(role.id)} className="print-static rounded-lg bg-slate-100 px-2 py-1 text-[11px] font-bold text-slate-700">{role.title}</button>)}{impactedPeople.map((person) => <button key={person.id} onClick={() => onOpenPerson(person.id)} className="print-static rounded-lg bg-setel-50 px-2 py-1 text-[11px] font-bold text-setel-800">{person.name}</button>)}</div></article>)}</div></div>
    </div>
    <EvidenceDrawer event={evidenceEvent} onClose={() => setEvidenceEvent(null)} />
  </section>
}
