// Builds the initial data payload for a signed-in user, limited to what their role may see.
import { db } from '../db/index.js'
import { COLLECTIONS, KV_KEYS } from '../db/collections.js'
import { portalOf } from './access.js'
import { strip } from './passwords.js'

const PUBLIC_FACULTY = ['id', 'employeeId', 'title', 'firstName', 'lastName', 'name', 'gender', 'designation', 'email', 'departmentId', 'qualifications', 'specialization', 'subjectIds', 'batchIds', 'photo', 'status']
const pick = (o, keys) => Object.fromEntries(keys.filter((k) => k in o).map((k) => [k, o[k]]))

async function loadAll() {
  const out = {}
  for (const c of COLLECTIONS) out[c] = await db.all(c)
  for (const k of KV_KEYS) out[k] = (await db.kvGet(k)) ?? {}
  return out
}

function audienceMatch(aud, user, me) {
  if (!aud) return false
  if (aud.all || aud.userIds?.includes(user.id)) return true
  if (aud.roles && !aud.roles.includes(user.role)) return false
  if (aud.batchIds?.length && !aud.batchIds.includes(me?.batchId)) return false
  return !!(aud.roles || aud.batchIds?.length)
}

export async function buildBootstrap(user) {
  const s = await loadAll()
  s.users = s.users.map(strip)
  const portal = portalOf(user.role)
  if (portal === 'admin') return { ...s, version: 3 }

  if (portal === 'faculty') {
    return { ...s, payments: [], feeStructures: [], users: s.users.map((u) => pick(u, ['id', 'name', 'email', 'role', 'refId', 'refType', 'status'])), version: 3 }
  }

  // Student: own records plus shared, non-sensitive data
  const me = s.students.find((x) => x.id === user.refId)
  const published = new Set(s.exams.filter((e) => e.status === 'Published').map((e) => e.id))
  return {
    ...s,
    version: 3,
    students: me ? [me] : [],
    users: s.users.filter((u) => u.refType !== 'student' || u.id === user.id).map((u) => pick(u, ['id', 'name', 'role', 'refId', 'refType', 'status'])),
    faculty: s.faculty.map((f) => pick(f, PUBLIC_FACULTY)),
    attendance: s.attendance.filter((r) => r.batchId === me?.batchId).map((r) => ({ ...r, marks: r.marks[me.id] ? { [me.id]: r.marks[me.id] } : {}, history: [] })),
    leaves: s.leaves.filter((l) => l.applicantType === 'student' && l.applicantId === me?.id),
    results: s.results.filter((r) => r.studentId === me?.id && published.has(r.examId)),
    exams: s.exams.filter((e) => e.batchIds.includes(me?.batchId)),
    submissions: s.submissions.filter((x) => x.studentId === me?.id),
    payments: s.payments.filter((p) => p.studentId === me?.id),
    feeStructures: s.feeStructures.filter((f) => f.batchId === me?.batchId),
    conversations: s.conversations.filter((c) => c.participants.includes(user.id)),
    correctionRequests: s.correctionRequests.filter((r) => r.studentId === me?.id),
    notifications: s.notifications.filter((n) => audienceMatch(n.audience, user, me)),
    progress: me ? { [me.id]: s.progress[me.id] ?? {} } : {},
    activity: [], sessionLogs: {},
    permissions: { [user.role]: s.permissions[user.role] ?? {} },
  }
}
