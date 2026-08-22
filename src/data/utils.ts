import { assignments, dataIssues, organisationEvents, people, roles } from './demoData'
import type {
  Assignment,
  DataIssue,
  ISODate,
  OrganisationComparison,
  OrganisationEvent,
  OrganisationSnapshot,
  Person,
  Role,
  RoleAtDate,
} from './types'

const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/

function assertDate(date: string): asserts date is ISODate {
  if (!DAY_PATTERN.test(date) || Number.isNaN(Date.parse(`${date}T00:00:00Z`))) {
    throw new Error(`Invalid date "${date}". Expected YYYY-MM-DD.`)
  }
}

function isOnOrBefore(dateA: string, dateB: string) {
  return dateA <= dateB
}

function assignmentIsActive(assignment: Assignment, date: string) {
  return isOnOrBefore(assignment.startDate, date) && (!assignment.endDate || isOnOrBefore(date, assignment.endDate))
}

function roleIsActive(role: Role, date: string) {
  return isOnOrBefore(role.createdAt, date) && (!role.closedAt || isOnOrBefore(date, role.closedAt))
}

function eventValueKey(value: unknown) {
  return JSON.stringify(value ?? null)
}

export function isOrganisationEventActive(event: OrganisationEvent) {
  return event.recordStatus !== 'SUPERSEDED' && event.recordStatus !== 'REJECTED'
}

function titleAtDate(role: Role, date: string) {
  let title = role.title
  const futureRenames = organisationEvents
    .filter((event) => isOrganisationEventActive(event) && event.roleId === role.id && event.eventType === 'ROLE_RENAMED' && event.effectiveDate > date)
    .sort((a, b) => b.effectiveDate.localeCompare(a.effectiveDate))

  for (const event of futureRenames) {
    if (typeof event.previousValue === 'string') title = event.previousValue
  }
  return title
}

function headcountAtDate(role: Role, date: string) {
  let headcount = role.headcount
  const futureChanges = organisationEvents
    .filter((event) => isOrganisationEventActive(event) && event.roleId === role.id && event.eventType === 'HEADCOUNT_CHANGED' && event.effectiveDate > date)
    .sort((a, b) => b.effectiveDate.localeCompare(a.effectiveDate))

  for (const event of futureChanges) {
    if (typeof event.previousValue === 'number') headcount = event.previousValue
  }
  return headcount
}

function personIsPresent(person: Person, date: string) {
  if (person.joinDate > date) return false
  const exit = organisationEvents
    .filter((event) => isOrganisationEventActive(event) && event.personId === person.id && event.eventType === 'PERSON_EXITED')
    .sort((a, b) => a.effectiveDate.localeCompare(b.effectiveDate))[0]
  return !exit || date < exit.effectiveDate
}

function assignmentIdentity(assignment: Assignment) {
  return `${assignment.roleId}:${assignment.managerPersonId ?? 'none'}`
}

function unique<T>(items: T[]) {
  return [...new Set(items)]
}

export function getPeopleOccupyingRole(roleId: string, date: string): Person[] {
  assertDate(date)
  if (!roles.some((role) => role.id === roleId)) return []

  const personIds = unique(
    assignments
      .filter((assignment) => assignment.roleId === roleId && assignmentIsActive(assignment, date))
      .map((assignment) => assignment.personId),
  )

  return personIds
    .map((personId) => people.find((person) => person.id === personId))
    .filter((person): person is Person => Boolean(person))
}

export function getOrganisationAtDate(date: string): OrganisationSnapshot {
  assertDate(date)
  const activeAssignments = assignments.filter((assignment) => assignmentIsActive(assignment, date))
  const activeRoles: RoleAtDate[] = roles
    .filter((role) => roleIsActive(role, date))
    .map((role) => {
      const roleAssignments = activeAssignments.filter((assignment) => assignment.roleId === role.id)
      const occupantIds = unique(roleAssignments.map((assignment) => assignment.personId))
      const historicalHeadcount = headcountAtDate(role, date)
      return {
        ...role,
        headcount: historicalHeadcount,
        titleAtDate: titleAtDate(role, date),
        assignments: roleAssignments.map((assignment) => ({ ...assignment })),
        occupantIds,
        vacancyCount: Math.max(0, historicalHeadcount - occupantIds.length),
      }
    })

  return {
    date,
    roles: activeRoles,
    people: people.filter((person) => personIsPresent(person, date)).map((person) => ({ ...person })),
    assignments: activeAssignments.map((assignment) => ({ ...assignment })),
    vacancies: activeRoles
      .filter((role) => role.vacancyCount > 0)
      .map((role) => ({ roleId: role.id, title: role.titleAtDate, count: role.vacancyCount })),
  }
}

export function getPersonJourney(personId: string) {
  const person = people.find((item) => item.id === personId)
  if (!person) return null

  return {
    person: { ...person },
    assignments: assignments
      .filter((assignment) => assignment.personId === personId)
      .sort((a, b) => a.startDate.localeCompare(b.startDate))
      .map((assignment) => ({
        ...assignment,
        role: roles.find((role) => role.id === assignment.roleId),
        manager: people.find((manager) => manager.id === assignment.managerPersonId),
      })),
    events: organisationEvents
      .filter((event) => isOrganisationEventActive(event) && event.personId === personId)
      .sort((a, b) => a.effectiveDate.localeCompare(b.effectiveDate))
      .map((event) => ({ ...event })),
  }
}

export function getRoleHistory(roleId: string) {
  const role = roles.find((item) => item.id === roleId)
  if (!role) return null

  return {
    role: { ...role },
    events: organisationEvents
      .filter((event) => isOrganisationEventActive(event) && event.roleId === roleId)
      .sort((a, b) => a.effectiveDate.localeCompare(b.effectiveDate))
      .map((event) => ({ ...event })),
    assignments: assignments
      .filter((assignment) => assignment.roleId === roleId)
      .sort((a, b) => a.startDate.localeCompare(b.startDate))
      .map((assignment) => ({
        ...assignment,
        person: people.find((person) => person.id === assignment.personId),
      })),
  }
}

export function compareOrganisationDates(dateA: string, dateB: string): OrganisationComparison {
  assertDate(dateA)
  assertDate(dateB)
  const snapshotA = getOrganisationAtDate(dateA)
  const snapshotB = getOrganisationAtDate(dateB)
  const roleIdsA = new Set(snapshotA.roles.map((role) => role.id))
  const roleIdsB = new Set(snapshotB.roles.map((role) => role.id))
  const peopleIdsA = new Set(snapshotA.people.map((person) => person.id))
  const peopleIdsB = new Set(snapshotB.people.map((person) => person.id))
  const assignmentsA = new Map<string, string[]>()
  const assignmentsB = new Map<string, string[]>()

  for (const assignment of snapshotA.assignments) {
    assignmentsA.set(assignment.personId, [...(assignmentsA.get(assignment.personId) ?? []), assignmentIdentity(assignment)].sort())
  }
  for (const assignment of snapshotB.assignments) {
    assignmentsB.set(assignment.personId, [...(assignmentsB.get(assignment.personId) ?? []), assignmentIdentity(assignment)].sort())
  }

  const changedPersonIds = unique([...peopleIdsA, ...peopleIdsB]).filter((personId) => {
    if (!peopleIdsA.has(personId) || !peopleIdsB.has(personId)) return false
    return JSON.stringify(assignmentsA.get(personId) ?? []) !== JSON.stringify(assignmentsB.get(personId) ?? [])
  })

  const startDate = dateA < dateB ? dateA : dateB
  const endDate = dateA < dateB ? dateB : dateA

  return {
    dateA,
    dateB,
    addedRoleIds: [...roleIdsB].filter((id) => !roleIdsA.has(id)),
    removedRoleIds: [...roleIdsA].filter((id) => !roleIdsB.has(id)),
    joinedPersonIds: [...peopleIdsB].filter((id) => !peopleIdsA.has(id)),
    departedPersonIds: [...peopleIdsA].filter((id) => !peopleIdsB.has(id)),
    changedPersonIds,
    headcountDelta: snapshotB.people.length - snapshotA.people.length,
    events: organisationEvents
      .filter((event) => isOrganisationEventActive(event) && event.effectiveDate > startDate && event.effectiveDate <= endDate)
      .sort((a, b) => a.effectiveDate.localeCompare(b.effectiveDate))
      .map((event) => ({ ...event })),
  }
}

function generatedIssue(
  id: string,
  severity: DataIssue['severity'],
  type: string,
  recordReference: string,
  message: string,
  suggestedAction: string,
): DataIssue {
  return { id, severity, type, recordReference, message, suggestedAction, status: 'OPEN' }
}

export function validateRecords(): DataIssue[] {
  const issues = dataIssues.map((issue) => ({ ...issue }))
  const knownIssueTypes = new Set(issues.map((issue) => issue.type))
  const personIds = new Set(people.map((person) => person.id))
  const roleIds = new Set(roles.map((role) => role.id))

  for (const assignment of assignments) {
    if (!personIds.has(assignment.personId)) {
      issues.push(generatedIssue(`generated-person-${assignment.id}`, 'HIGH', 'UNKNOWN_PERSON', assignment.id, `Assignment references unknown person ${assignment.personId}.`, 'Correct or remove the person reference.'))
    }
    if (!roleIds.has(assignment.roleId)) {
      issues.push(generatedIssue(`generated-role-${assignment.id}`, 'HIGH', 'UNKNOWN_ROLE', assignment.id, `Assignment references unknown role ${assignment.roleId}.`, 'Correct or remove the role reference.'))
    }
    if (assignment.managerPersonId && !personIds.has(assignment.managerPersonId)) {
      issues.push(generatedIssue(`generated-manager-${assignment.id}`, 'HIGH', 'UNKNOWN_MANAGER', assignment.id, `Assignment references unknown manager ${assignment.managerPersonId}.`, 'Correct the manager reference.'))
    }
    if (assignment.confidence < 0 || assignment.confidence > 1) {
      issues.push(generatedIssue(`generated-confidence-${assignment.id}`, 'HIGH', 'INVALID_CONFIDENCE', assignment.id, 'Assignment confidence must be between 0 and 1.', 'Correct the confidence value.'))
    }
    if (assignment.endDate && assignment.endDate < assignment.startDate) {
      issues.push(generatedIssue(`generated-date-${assignment.id}`, 'HIGH', 'INVALID_DATE_RANGE', assignment.id, 'Assignment end date is before its start date.', 'Correct the assignment dates.'))
    }
  }

  const assignmentsByPerson = new Map<string, Assignment[]>()
  for (const assignment of assignments) {
    assignmentsByPerson.set(assignment.personId, [...(assignmentsByPerson.get(assignment.personId) ?? []), assignment])
  }
  if (!knownIssueTypes.has('MISSING_END_DATE')) {
    for (const personAssignments of assignmentsByPerson.values()) {
      const ordered = personAssignments.sort((a, b) => a.startDate.localeCompare(b.startDate))
      ordered.forEach((assignment, index) => {
        const laterAssignment = ordered[index + 1]
        if (laterAssignment && !assignment.endDate) {
          issues.push(generatedIssue(`generated-missing-end-${assignment.id}`, 'HIGH', 'MISSING_END_DATE', assignment.id, 'An open assignment is followed by a later assignment.', 'Confirm and add the earlier assignment end date.'))
        }
      })
    }
  }

  if (!knownIssueTypes.has('CONFLICTING_EVENT_DATE')) {
    const managerChanges = new Map<string, OrganisationEvent[]>()
    for (const event of organisationEvents.filter((item) => isOrganisationEventActive(item) && item.eventType === 'MANAGER_CHANGED')) {
      const key = `${event.personId}:${eventValueKey(event.previousValue)}:${eventValueKey(event.newValue)}`
      managerChanges.set(key, [...(managerChanges.get(key) ?? []), event])
    }
    for (const events of managerChanges.values()) {
      if (new Set(events.map((event) => event.effectiveDate)).size > 1) {
        issues.push(generatedIssue(`generated-event-conflict-${events[0].personId}`, 'HIGH', 'CONFLICTING_EVENT_DATE', events.map((event) => event.id).join(','), 'Equivalent manager changes have different effective dates.', 'Select the most authoritative source and resolve the other record.'))
      }
    }
  }

  if (!knownIssueTypes.has('LOW_CONFIDENCE_EVENT')) {
    for (const event of organisationEvents.filter((item) => isOrganisationEventActive(item) && item.confidence < 0.5)) {
      issues.push(generatedIssue(`generated-low-confidence-${event.id}`, 'LOW', 'LOW_CONFIDENCE_EVENT', event.id, `Event confidence is ${Math.round(event.confidence * 100)}%.`, 'Verify the event against an authoritative source.'))
    }
  }

  return issues.sort((a, b) => {
    const rank = { HIGH: 0, MEDIUM: 1, LOW: 2 }
    return rank[a.severity] - rank[b.severity] || a.id.localeCompare(b.id)
  })
}
