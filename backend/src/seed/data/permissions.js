export const MODULES = ['dashboard', 'students', 'faculty', 'departments', 'courses', 'subjects', 'timetable', 'attendance', 'leaves', 'examinations', 'results', 'assignments', 'learning', 'fees', 'announcements', 'reports', 'users', 'roles', 'settings', 'messages']
export const ACTIONS = ['view', 'create', 'edit', 'delete', 'approve', 'export']

export const ROLES = [
  { id: 'Super Admin', system: true, description: 'Full access to every module' },
  { id: 'Admin', system: true, description: 'College administration' },
  { id: 'Principal', system: true, description: 'Institution head — approvals and reports' },
  { id: 'HOD', system: true, description: 'Head of department — manages own department' },
  { id: 'Faculty', system: true, description: 'Teaching staff — assigned classes and students' },
  { id: 'Non-teaching Staff', system: true, description: 'Office and support staff' },
  { id: 'Student', system: true, description: 'Own records and shared resources' },
]

const all = Object.fromEntries(MODULES.map((m) => [m, [...ACTIONS]]))
const only = (spec) => Object.fromEntries(MODULES.map((m) => [m, spec[m] ?? []]))

export const DEFAULT_PERMISSIONS = {
  'Super Admin': all,
  Admin: { ...all, roles: ['view'], settings: ['view', 'edit'] },
  Principal: only({ dashboard: ['view'], students: ['view', 'export'], faculty: ['view', 'export'], departments: ['view'], courses: ['view'], subjects: ['view'], timetable: ['view'], attendance: ['view', 'export', 'edit'], leaves: ['view', 'approve', 'export'], examinations: ['view', 'approve', 'export'], results: ['view', 'approve', 'export'], fees: ['view', 'export'], announcements: ['view', 'create', 'edit'], reports: ['view', 'export'], messages: ['view', 'create'] }),
  HOD: only({ dashboard: ['view'], students: ['view', 'export'], faculty: ['view'], courses: ['view', 'create', 'edit'], subjects: ['view'], timetable: ['view'], attendance: ['view', 'create', 'edit', 'export'], leaves: ['view', 'approve', 'export'], examinations: ['view', 'create', 'edit', 'approve', 'export'], results: ['view', 'create', 'edit', 'approve', 'export'], assignments: ['view', 'create', 'edit', 'approve'], learning: ['view', 'create', 'edit'], announcements: ['view', 'create'], reports: ['view', 'export'], messages: ['view', 'create'] }),
  Faculty: only({ dashboard: ['view'], students: ['view', 'export'], courses: ['view', 'create', 'edit'], subjects: ['view'], timetable: ['view'], attendance: ['view', 'create', 'edit', 'export'], leaves: ['view', 'approve'], examinations: ['view', 'create', 'edit'], results: ['view', 'create', 'edit'], assignments: ['view', 'create', 'edit', 'approve'], learning: ['view', 'create', 'edit'], announcements: ['view'], reports: ['view', 'export'], messages: ['view', 'create'] }),
  'Non-teaching Staff': only({ dashboard: ['view'], students: ['view'], fees: ['view', 'create'], announcements: ['view'], messages: ['view', 'create'] }),
  Student: only({ dashboard: ['view'], timetable: ['view'], attendance: ['view'], leaves: ['view', 'create'], examinations: ['view'], results: ['view'], assignments: ['view', 'create'], learning: ['view'], announcements: ['view'], messages: ['view', 'create'] }),
}

export const ADMIN_ROLES = ['Super Admin', 'Admin', 'Principal', 'Non-teaching Staff']
export const FACULTY_ROLES = ['Faculty', 'HOD']
export const portalFor = (role) => (role === 'Student' ? 'student' : FACULTY_ROLES.includes(role) ? 'faculty' : 'admin')
export const homeFor = (role) => ({ student: '/student/dashboard', faculty: '/dashboard', admin: '/admin/dashboard' })[portalFor(role)]
