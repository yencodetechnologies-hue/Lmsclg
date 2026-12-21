// Builds the complete demo database. Every record links by id so all three portals stay consistent.
import { addDays, rng, today, ymd } from '../lib/utils.js'
import { buildAnnouncements } from './announcements.js'
import { buildAssignments } from './assignments.js'
import { buildAttendance } from './attendance.js'
import { buildBatches, PHASES } from './batches.js'
import { buildLearning } from './courses.js'
import { buildDepartments } from './departments.js'
import { buildExams } from './examinations.js'
import { buildFaculty } from './faculty.js'
import { buildFees } from './fees.js'
import { buildLeaves } from './leaves.js'
import { buildMessages } from './messages.js'
import { DEFAULT_PERMISSIONS, ROLES } from './permissions.js'
import { buildStudents } from './students.js'
import { buildSubjects } from './subjects.js'
import { buildTimetable } from './timetable.js'

export const DEMO_PASSWORDS = { admin: 'Admin@123', faculty: 'Faculty@123', student: 'Student@123', principal: 'Principal@123', hod: 'Hod@123' }

export function buildSeed() {
  const departments = buildDepartments()
  const batches = buildBatches()
  const subjects = buildSubjects(departments)
  const faculty = buildFaculty()
  const students = buildStudents(batches, faculty)
  const timetable = buildTimetable(batches, subjects, faculty, departments)

  // Derive faculty ↔ subject/batch assignments from the timetable
  timetable.forEach((t) => {
    const f = faculty.find((x) => x.id === t.facultyId)
    if (!f.subjectIds.includes(t.subjectId)) f.subjectIds.push(t.subjectId)
    if (!f.batchIds.includes(t.batchId)) f.batchIds.push(t.batchId)
    const s = subjects.find((x) => x.id === t.subjectId)
    if (!s.facultyIds.includes(t.facultyId)) s.facultyIds.push(t.facultyId)
  })
  if (!faculty[0].batchIds.includes('b-22')) faculty[0].batchIds.push('b-22')
  departments.forEach((d) => { d.hodId = (d.id === 'dep-ped' ? faculty[1] : faculty.find((f) => f.departmentId === d.id))?.id ?? null })

  const { courses, chapters, topics, materials } = buildLearning(subjects, batches, faculty)
  const leaves = buildLeaves(students, faculty)
  const attendance = buildAttendance(timetable, students, leaves)
  const { exams, results } = buildExams(subjects, batches, faculty, students)
  const { assignments, submissions } = buildAssignments(students)
  const { feeStructures, payments } = buildFees(batches, students)
  const announcements = buildAnnouncements()
  const conversations = buildMessages()

  // Learning progress: { [studentId]: { [materialId]: { at, minutes } } }
  const progress = {}
  const r = rng(21), t = today()
  const pedMats = materials.filter((m) => m.courseId === 'crs-ped')
  students.filter((s) => s.batchId === 'b-23').forEach((s, i) => {
    if (i === 0) { progress[s.id] = { [pedMats[0].id]: { at: ymd(addDays(t, -12)), minutes: 4 }, [pedMats[1].id]: { at: ymd(addDays(t, -9)), minutes: 2 } }; return }
    if (r() < 0.4) progress[s.id] = { [pedMats[Math.floor(r() * 3)].id]: { at: ymd(addDays(t, -Math.floor(r() * 28))), minutes: Math.ceil(r() * 3) } }
  })

  // Accounts (demo only — passwords in plain text are NOT acceptable in production)
  const users = [
    { id: 'U-ADMIN', email: 'admin@yencode.edu', password: DEMO_PASSWORDS.admin, role: 'Super Admin', refType: 'staff', refId: null, name: 'Administrator', status: 'Active' },
    { id: 'U-PRINCIPAL', email: 'principal@yencode.edu', password: DEMO_PASSWORDS.principal, role: 'Principal', refType: 'staff', refId: null, name: 'Dr. Ramesh Babu', status: 'Active' },
    ...faculty.map((f, i) => ({ id: `U-${f.id}`, email: f.email, password: i === 1 ? DEMO_PASSWORDS.hod : DEMO_PASSWORDS.faculty, role: i === 1 ? 'HOD' : 'Faculty', refType: 'faculty', refId: f.id, name: f.name, status: 'Active' })),
    ...students.map((s) => ({ id: `U-${s.id}`, email: s.email, password: DEMO_PASSWORDS.student, role: 'Student', refType: 'student', refId: s.id, name: s.name, status: 'Active' })),
  ]
  users.find((u) => u.refId === 'F002').email = 'hod@yencode.edu'
  faculty[1].email = 'hod@yencode.edu'

  const notifications = [
    { id: 'N-1', title: 'Leave approved', text: 'Your leave request was approved.', link: '/student/leaves', at: `${ymd(addDays(t, -1))}T18:00:00`, audience: { userIds: ['U-STU0229'] }, readBy: [] },
    { id: 'N-2', title: 'New assignment', text: 'Immunization schedule quiz — due in 10 days.', link: '/student/assignments', at: `${ymd(addDays(t, -1))}T10:00:00`, audience: { batchIds: ['b-23'] }, readBy: [] },
    { id: 'N-3', title: 'Leave request pending', text: 'A student in 2024-3-CP(E) applied for leave today.', link: '/leaves', at: `${ymd(addDays(t, -1))}T09:15:00`, audience: { userIds: ['U-F001'] }, readBy: [] },
    { id: 'N-4', title: 'Roster published', text: 'The January duty roster is now available.', link: '/schedule', at: `${ymd(addDays(t, -2))}T11:00:00`, audience: { roles: ['Faculty', 'HOD'] }, readBy: [] },
    { id: 'N-5', title: 'Faculty leave requests', text: '2 faculty leave requests are waiting for approval.', link: '/admin/leaves', at: `${ymd(addDays(t, -1))}T11:00:00`, audience: { roles: ['Super Admin', 'Admin', 'Principal'] }, readBy: [] },
  ]

  return {
    version: 4, seededAt: new Date().toISOString(),
    settings: { institution: 'Yencode Medical College', academicYear: '2026-27', attendanceThreshold: 75, phases: PHASES, leaveTypes: ['Medical', 'Casual', 'Personal', 'Duty', 'Family'], demoMode: true },
    departments, batches, subjects, faculty, students, timetable, overrides: {},
    courses, chapters, topics, materials, progress,
    attendance, leaves, exams, results, assignments, submissions,
    feeStructures, payments, announcements, notifications, conversations,
    users, roles: ROLES, permissions: DEFAULT_PERMISSIONS, correctionRequests: [], sessionLogs: {},
    activity: [
      { id: 'ACT-1', at: `${ymd(addDays(t, -1))}T18:00:00`, userId: 'U-F001', userName: 'Dr. Arjun Mehta', module: 'Leaves', action: 'Approved', detail: '5 student leave requests for 2024-3-CP(E)' },
      { id: 'ACT-2', at: `${ymd(addDays(t, -2))}T11:00:00`, userId: 'U-ADMIN', userName: 'Administrator', module: 'Timetable', action: 'Published', detail: 'January duty roster' },
      { id: 'ACT-3', at: `${ymd(addDays(t, -3))}T15:20:00`, userId: 'U-ADMIN', userName: 'Administrator', module: 'Examinations', action: 'Published results', detail: 'Pediatrics Practical — Case Presentation' },
    ],
  }
}
