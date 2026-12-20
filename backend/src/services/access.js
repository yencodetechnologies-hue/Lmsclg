// Server-side authorization. The frontend hides what a role cannot do; these rules
// make sure the API refuses it as well.
import { db } from '../db/index.js'

export const ADMIN_ROLES = ['Super Admin', 'Admin', 'Principal', 'Non-teaching Staff']
export const FACULTY_ROLES = ['Faculty', 'HOD']
export const portalOf = (role) => (role === 'Student' ? 'student' : FACULTY_ROLES.includes(role) ? 'faculty' : 'admin')

// collection → permission module
export const MODULE_OF = {
  students: 'students', faculty: 'faculty', departments: 'departments', batches: 'subjects', subjects: 'subjects', timetable: 'timetable',
  attendance: 'attendance', leaves: 'leaves', exams: 'examinations', results: 'results', assignments: 'assignments', submissions: 'assignments',
  courses: 'courses', chapters: 'courses', topics: 'courses', materials: 'courses', feeStructures: 'fees', payments: 'fees',
  announcements: 'announcements', users: 'users', roles: 'roles', correctionRequests: 'attendance',
}
const KV_MODULE = { settings: ['settings', 'edit'], permissions: ['roles', 'edit'], overrides: ['timetable', 'edit'], sessionLogs: ['attendance', 'create'] }

export async function permissionsFor(role) {
  const all = (await db.kvGet('permissions')) ?? {}
  return all[role] ?? {}
}
export const can = (perms, module, action) => !!perms?.[module]?.includes(action)

class Forbidden extends Error { constructor(m) { super(m); this.status = 403 } }
const deny = (m) => { throw new Forbidden(m) }

const STUDENT_EDITABLE = ['mobile', 'emergencyContact', 'guardianPhone', 'bloodGroup', 'address', 'city', 'postalCode', 'photo']
const sameExcept = (a, b, allowed) => Object.keys({ ...a, ...b }).every((k) => allowed.includes(k) || JSON.stringify(a?.[k]) === JSON.stringify(b?.[k]))

// Checks one document change. prev = stored document (or undefined), next = new document (or null for delete)
export async function authorizeDoc(user, perms, coll, prev, next) {
  const action = !next ? 'delete' : prev ? 'edit' : 'create'
  const me = user.refId, uid = user.id, role = user.role
  const doc = next ?? prev

  // Collections every signed-in user may write to, with ownership rules
  if (coll === 'notifications') {
    if (action === 'delete') return deny('Notifications cannot be deleted')
    if (action === 'edit' && !sameExcept(prev, next, ['readBy'])) return deny('Only read status can change')
    return
  }
  if (coll === 'activity') { if (action !== 'create' || doc.userId !== uid) deny('Activity log entries are append-only'); return }
  if (coll === 'conversations') { if (!doc.participants?.includes(uid)) deny('Not a participant in this conversation'); if (action === 'delete') deny('Conversations cannot be deleted'); return }

  if (role === 'Student') {
    if (coll === 'leaves' && doc.applicantType === 'student' && doc.applicantId === me && action !== 'delete') {
      if (action === 'edit' && !sameExcept(prev, next, ['status', 'remarks']) ) deny('You can only withdraw or reply to your leave')
      if (action === 'edit' && next.status !== prev.status && !['Cancelled', 'Pending'].includes(next.status)) deny('Students cannot approve leave')
      if (action === 'create' && next.status !== 'Pending') deny('New leave must be pending')
      return
    }
    if (coll === 'submissions' && doc.studentId === me && action !== 'delete') { if (['Evaluated', 'Under Review'].includes(next.status) || next.marks != null) deny('Students cannot grade submissions'); return }
    if (coll === 'correctionRequests' && action === 'create' && doc.studentId === me && doc.status === 'Pending') return
    if (coll === 'students' && action === 'edit' && doc.id === me && sameExcept(prev, next, STUDENT_EDITABLE)) return
    return deny(`Students cannot ${action} ${coll}`)
  }

  if (FACULTY_ROLES.includes(role)) {
    if (coll === 'faculty' && doc.id === me && action === 'edit') {
      if (!sameExcept(prev, next, ['mobile', 'phone', 'secondaryContact', 'address', 'city', 'postalCode', 'country', 'languages', 'bloodGroup', 'dob', 'photo', 'pendingChanges'])) deny('Official details need admin approval')
      return
    }
    if (coll === 'leaves' && doc.applicantType === 'faculty') {
      if (doc.applicantId !== me) deny('Not your leave'); if (action === 'edit' && next.status !== prev.status && !['Cancelled'].includes(next.status)) deny('You cannot approve your own leave'); return
    }
    // Course content and own assignments: removing items counts as editing
    if (['chapters', 'topics', 'materials'].includes(coll) && action === 'delete') { if (!can(perms, 'courses', 'edit') && !can(perms, 'learning', 'edit')) deny('Not allowed'); return }
    if (coll === 'materials' && (can(perms, 'learning', action) || can(perms, 'courses', action))) return
    if ((coll === 'assignments' || coll === 'submissions') && action === 'delete') { const a = coll === 'assignments' ? prev : await db.get('assignments', prev.assignmentId); if (a?.facultyId !== me) deny('Not your assignment'); return }
    if (coll === 'exams' && action === 'edit' && prev.status !== next.status && next.status === 'Published' && !can(perms, 'results', 'approve')) deny('Only authorized users can publish results')
    if (coll === 'results' && prev && (await db.get('exams', prev.examId))?.status === 'Published') deny('Results are published and locked')
  }

  if (coll === 'exams' && action === 'edit' && prev.status !== next.status && next.status === 'Published' && !can(perms, 'results', 'approve')) deny('Only authorized users can publish results')
  if (coll === 'leaves' && action === 'edit') {
    // Deciding or commenting on someone else's leave needs the approve permission
    if (can(perms, 'leaves', 'approve') && sameExcept(prev, next, ['status', 'remarks', 'approverId', 'decidedAt'])) return
    if (prev.status !== next.status && ['Approved', 'Rejected', 'Info Requested'].includes(next.status)) deny('Not allowed to decide leave')
  }
  const module = MODULE_OF[coll]
  if (!module) deny(`Unknown collection ${coll}`)
  if (!can(perms, module, action)) deny(`${role} cannot ${action} ${coll}`)
}

export async function authorizeKv(user, perms, key, prev, next) {
  if (key === 'progress') {
    // Students only receive and send their own slice; the route merges it into the full object
    if (user.role === 'Student') { if (Object.keys(next ?? {}).some((k) => k !== user.refId)) deny('You can only update your own learning progress'); return }
    if (!can(perms, 'learning', 'edit')) deny('Not allowed'); return
  }
  const rule = KV_MODULE[key]
  if (!rule) deny(`Unknown setting ${key}`)
  if (user.role === 'Super Admin') return
  if (!can(perms, rule[0], rule[1])) deny(`${user.role} cannot change ${key}`)
}
