import { useMemo, useState } from 'react'
import { ArrowRight, BriefcaseBusiness, Building2, CalendarDays, GitBranch, Search, Sparkles, UserRound, UsersRound } from 'lucide-react'
import { DEMO_PERIOD, getOrganisationAtDate, getPersonJourney, people, roles, type OrganisationEvent } from '../../data'
import { ConfidenceBadge, EvidenceDrawer, displayEventValue, eventLabel, formatEventDate } from './EvidenceDrawer'

type Props = {
  selectedPersonId: string
  onSelectPerson: (personId: string) => void
  onOpenRole: (roleId: string) => void
}

function journeyTreatment(event: OrganisationEvent) {
  if (event.eventType === 'PERSON_JOINED') return { icon: UsersRound, border: 'border-setel-200', iconStyle: 'bg-setel-100 text-setel-800', label: 'text-setel-700' }
  if (event.eventType === 'PERSON_PROMOTED') return { icon: Sparkles, border: 'border-setel-300', iconStyle: 'bg-setel-100 text-setel-800', label: 'text-setel-800' }
  if (event.eventType === 'PERSON_TRANSFERRED') return { icon: GitBranch, border: 'border-setel-300', iconStyle: 'bg-setel-100 text-setel-800', label: 'text-setel-700' }
  if (event.eventType === 'MANAGER_CHANGED' || event.eventType === 'REPORTING_LINE_CHANGED') return { icon: UserRound, border: 'border-warning-200', iconStyle: 'bg-warning-100 text-warning-800', label: 'text-warning-700' }
  return { icon: BriefcaseBusiness, border: 'border-slate-200', iconStyle: 'bg-slate-100 text-slate-700', label: 'text-slate-600' }
}

function managerAtEvent(personId: string, date: string) {
  const snapshot = getOrganisationAtDate(date)
  const assignment = snapshot.assignments.filter((item) => item.personId === personId).sort((a, b) => a.startDate.localeCompare(b.startDate)).at(-1)
  return people.find((person) => person.id === assignment?.managerPersonId)?.name ?? 'Not recorded'
}

function roleTitleAtEvent(event: OrganisationEvent) {
  if (!event.roleId) return null
  return getOrganisationAtDate(event.effectiveDate).roles.find((role) => role.id === event.roleId)?.titleAtDate ?? roles.find((role) => role.id === event.roleId)?.title ?? null
}

export function PeopleJourneyScreen({ selectedPersonId, onSelectPerson, onOpenRole }: Props) {
  const [query, setQuery] = useState('')
  const [evidenceEvent, setEvidenceEvent] = useState<OrganisationEvent | null>(null)
  const selected = people.find((person) => person.id === selectedPersonId) ?? people[0]
  const journey = getPersonJourney(selected.id)
  const currentSnapshot = useMemo(() => getOrganisationAtDate(DEMO_PERIOD.end), [])
  const currentAssignment = currentSnapshot.assignments.filter((assignment) => assignment.personId === selected.id).sort((a, b) => a.startDate.localeCompare(b.startDate)).at(-1)
  const currentRole = currentSnapshot.roles.find((role) => role.id === currentAssignment?.roleId)
  const currentManager = people.find((person) => person.id === currentAssignment?.managerPersonId)
  const uniqueRoles = new Set(journey?.assignments.map((assignment) => assignment.roleId) ?? [])
  const departments = [...new Set(journey?.assignments.map((assignment) => assignment.role?.department).filter((department): department is string => Boolean(department)) ?? [])]
  const matchingPeople = people.filter((person) => `${person.name} ${person.email}`.toLowerCase().includes(query.toLowerCase()))
  const personEvents = journey?.events ?? []

  return <div className="grid grid-cols-1 gap-5 xl:grid-cols-[280px_minmax(0,1fr)]">
    <aside className="self-start rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_8px_28px_rgba(17,45,58,.05)] xl:sticky xl:top-28">
      <div className="relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Search people" placeholder="Search people" className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm placeholder:text-slate-400" /></div>
      <div className="mt-3 max-h-[540px] space-y-1 overflow-y-auto">{matchingPeople.map((person) => <button key={person.id} onClick={() => onSelectPerson(person.id)} className={`flex w-full items-center gap-3 rounded-xl p-3 text-left transition ${selected.id === person.id ? 'bg-setel-50 ring-1 ring-inset ring-setel-200' : 'hover:bg-slate-50'}`}><div className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl text-xs font-bold ${selected.id === person.id ? 'bg-setel-700 text-white' : 'bg-slate-100 text-slate-600'}`}>{person.initials}</div><div className="min-w-0"><p className="truncate text-sm font-bold text-slate-800">{person.name}</p><p className="truncate text-[11px] text-slate-400">{person.email}</p></div></button>)}</div>
    </aside>

    <div className="min-w-0 space-y-5">
      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_8px_28px_rgba(17,45,58,.05)]"><div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between"><div className="flex items-center gap-4"><div className="grid h-16 w-16 place-items-center rounded-2xl bg-setel-100 text-lg font-bold text-setel-800">{selected.initials}</div><div><h2 className="text-xl font-bold text-slate-950">{selected.name}</h2><p className="mt-1 text-sm text-slate-500">{selected.email}</p><span className="mt-2 inline-flex rounded-lg bg-setel-50 px-2.5 py-1 text-xs font-bold text-setel-700">{selected.status === 'ACTIVE' ? 'Active' : 'Exited'}</span></div></div><div className="grid grid-cols-2 gap-x-8 gap-y-4 text-sm md:grid-cols-3"><div><p className="text-xs text-slate-400">Join date</p><p className="mt-1 font-bold text-slate-800">{formatEventDate(selected.joinDate)}</p></div><div><p className="text-xs text-slate-400">Current role</p><p className="mt-1 font-bold text-slate-800">{currentRole?.titleAtDate ?? 'No active role'}</p></div><div><p className="text-xs text-slate-400">Current manager</p><p className="mt-1 font-bold text-slate-800">{currentManager?.name ?? 'Not recorded'}</p></div><div><p className="text-xs text-slate-400">Roles held</p><p className="mt-1 font-bold text-slate-800">{uniqueRoles.size}</p></div><div className="col-span-2"><p className="text-xs text-slate-400">Departments experienced</p><p className="mt-1 font-bold text-slate-800">{departments.join(', ') || 'Not recorded'}</p></div></div></div></section>

      {selected.id === 'person-aina-rahman' && <section className="flex gap-4 rounded-2xl border border-setel-200 bg-setel-50 p-5"><div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-setel-100 text-setel-800"><GitBranch size={20} /></div><div><h3 className="font-bold text-slate-900">Connected organisational context</h3><p className="mt-1 text-sm leading-6 text-slate-600">Aina’s transfer occurred during the split of Product Analytics into Product Analytics and Mobility Intelligence.</p></div></section>}

      <section><div className="mb-4 flex items-center justify-between"><div><h2 className="font-bold text-slate-950">Chronological journey</h2><p className="mt-1 text-sm text-slate-500">People movement linked to role and organisation changes.</p></div><span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-600">{personEvents.length} events</span></div>
        {personEvents.length ? <div className="overflow-x-auto pb-4"><div className="relative flex min-w-max gap-4 pt-5 before:absolute before:left-8 before:right-8 before:top-2 before:h-px before:bg-slate-200">{personEvents.map((event) => {
          const treatment = journeyTreatment(event)
          const EventIcon = treatment.icon
          const roleTitle = roleTitleAtEvent(event)
          return <article key={event.id} className={`relative w-[310px] shrink-0 rounded-2xl border bg-white p-5 shadow-[0_8px_24px_rgba(17,45,58,.05)] ${treatment.border}`}><div className="absolute -top-[18px] left-6 h-3 w-3 rounded-full bg-white ring-4 ring-setel-500" /><div className="flex items-start justify-between gap-3"><div className={`grid h-9 w-9 place-items-center rounded-xl ${treatment.iconStyle}`}><EventIcon size={18} /></div><ConfidenceBadge confidence={event.confidence} /></div><p className={`mt-4 text-xs font-bold ${treatment.label}`}>{eventLabel(event)}</p><p className="mt-1 text-sm font-bold text-slate-900">{formatEventDate(event.effectiveDate)}</p><div className="mt-4 grid grid-cols-[1fr_auto_1fr] items-center gap-2 rounded-xl bg-slate-50 p-3"><div className="min-w-0"><p className="text-[10px] font-bold text-slate-400">PREVIOUS</p><p className="mt-1 line-clamp-2 text-xs font-semibold text-slate-700">{event.eventType === 'PERSON_JOINED' ? 'Outside Setel' : displayEventValue(event.previousValue)}</p></div><ArrowRight size={14} className="text-slate-400" /><div className="min-w-0"><p className="text-[10px] font-bold text-slate-400">NEW</p><p className="mt-1 line-clamp-2 text-xs font-semibold text-slate-700">{displayEventValue(event.newValue) === 'Not recorded' ? roleTitle ?? 'Recorded change' : displayEventValue(event.newValue)}</p></div></div><div className="mt-4 space-y-2 text-xs"><div className="flex items-center justify-between gap-3"><span className="text-slate-400">Manager at this point</span><span className="font-semibold text-slate-700">{managerAtEvent(selected.id, event.effectiveDate)}</span></div><div className="flex items-center justify-between gap-3"><span className="text-slate-400">Source</span><span className="max-w-[170px] truncate font-semibold text-slate-700">{event.source}</span></div></div><p className="mt-4 line-clamp-3 min-h-[60px] text-xs leading-5 text-slate-500">{event.notes}</p><div className="mt-4 flex gap-2">{event.roleId && <button onClick={() => onOpenRole(event.roleId!)} className="flex flex-1 items-center justify-center gap-1 rounded-xl bg-setel-700 px-3 py-2 text-xs font-bold text-white hover:bg-setel-800">View role <ArrowRight size={13} /></button>}<button onClick={() => setEvidenceEvent(event)} className="flex flex-1 items-center justify-center rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">Evidence</button></div></article>
        })}</div></div> : <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">No journey events are recorded for this person.</div>}
      </section>
    </div>
    <EvidenceDrawer event={evidenceEvent} onClose={() => setEvidenceEvent(null)} />
  </div>
}
