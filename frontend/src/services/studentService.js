import { DEMO_PASSWORDS } from '../data/index.js'
import { store, insert, patch, removeItem, ok } from './store.js'
import { logActivity } from './activityService.js'
import { notify } from './notificationService.js'

const nextIds = (s, batch) => {
  const inBatch = s.students.filter((x) => x.batchId === batch.id)
  const n = Math.max(0, ...inBatch.map((x) => +x.roll.split('-')[1] || 0)) + 1
  const seq = Math.max(0, ...s.students.map((x) => +x.id.slice(3) || 0)) + 1
  return { id: `STU${String(seq).padStart(4, '0')}`, roll: `${batch.year}-${String(n).padStart(4, '0')}`, studentId: `YENC${String(batch.year).slice(2)}${String(n).padStart(3, '0')}`, admissionNo: `ADM/${batch.year}/${String(n).padStart(3, '0')}` }
}

export const studentService = {
  getStudents: () => ok(store.getState().students),
  getStudentById: (id) => ok(store.getState().students.find((s) => s.id === id)),
  async createStudent(data) {
    const s = store.getState()
    const batch = s.batches.find((b) => b.id === data.batchId)
    if (!batch) throw new Error('Select an academic batch.')
    if (s.users.some((u) => u.email.toLowerCase() === data.email.trim().toLowerCase())) throw new Error('A user with this email already exists.')
    const ids = nextIds(s, batch)
    const student = {
      programme: 'MBBS', status: 'Active', documents: [], photo: null, country: 'India', mentorId: null,
      ...data, ...ids, roll: data.roll || ids.roll, name: data.name.trim().toUpperCase(), email: data.email.trim().toLowerCase(), phase: batch.phase,
      admissionDate: data.admissionDate || new Date().toISOString().slice(0, 10),
    }
    insert('students', student)
    insert('users', { id: `U-${student.id}`, email: student.email, password: DEMO_PASSWORDS.student, role: 'Student', refType: 'student', refId: student.id, name: student.name, status: 'Active' })
    logActivity('Students', 'Created', `${student.name} (${student.studentId}) in ${batch.code}`)
    notify({ title: 'Welcome to Yencode', text: `Your student account is ready. Student ID ${student.studentId}.`, link: '/student/profile', audience: { userIds: [`U-${student.id}`] } })
    return { student, password: DEMO_PASSWORDS.student }
  },
  async updateStudent(id, data) {
    const s = store.getState()
    const prev = s.students.find((x) => x.id === id)
    const batch = s.batches.find((b) => b.id === (data.batchId ?? prev.batchId))
    patch('students', id, { ...data, phase: batch?.phase ?? prev.phase, ...(data.name ? { name: data.name.toUpperCase() } : {}) })
    if (data.email || data.name || data.status) patch('users', `U-${id}`, { ...(data.email ? { email: data.email } : {}), ...(data.name ? { name: data.name.toUpperCase() } : {}), ...(data.status ? { status: data.status === 'Active' ? 'Active' : 'Inactive' } : {}) })
    logActivity('Students', 'Updated', `${prev.name} (${prev.studentId})`)
    return true
  },
  async deactivateStudent(id) { return studentService.updateStudent(id, { status: 'Inactive' }) },
  async deleteStudent(id) {
    const st = store.getState().students.find((x) => x.id === id)
    removeItem('students', id); removeItem('users', `U-${id}`)
    logActivity('Students', 'Deleted', `${st?.name} (${st?.studentId})`)
    return true
  },
  async importStudents(rows) {
    const errors = []; let created = 0
    const s = store.getState()
    for (const [i, r] of rows.entries()) {
      const batch = s.batches.find((b) => b.code === r.batch || b.id === r.batch || b.name === r.batch)
      const dep = s.departments.find((d) => d.name === r.department || d.code === r.department)
      if (!r.name || !r.email || !batch) { errors.push(`Row ${i + 2}: name, email and a valid batch are required`); continue }
      try { await studentService.createStudent({ name: r.name, email: r.email, mobile: r.mobile ?? '', gender: r.gender ?? '', dob: r.dob ?? '', batchId: batch.id, departmentId: dep?.id ?? '', guardianName: r.guardianName ?? '', guardianPhone: r.guardianPhone ?? '', bloodGroup: r.bloodGroup ?? '' }); created++ } catch (e) { errors.push(`Row ${i + 2}: ${e.message}`) }
    }
    logActivity('Students', 'Imported CSV', `${created} created, ${errors.length} errors`)
    return { created, errors }
  },
  async addDocument(id, doc) { patch('students', id, (x) => ({ documents: [...(x.documents ?? []), doc] })); return true },
}
