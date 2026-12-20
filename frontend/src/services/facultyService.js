import { DEMO_PASSWORDS } from '../data/index.js'
import { store, insert, patch, ok } from './store.js'
import { logActivity } from './activityService.js'
import { notify } from './notificationService.js'

export const facultyService = {
  getFaculty: () => ok(store.getState().faculty),
  getFacultyById: (id) => ok(store.getState().faculty.find((f) => f.id === id)),
  async createFaculty(data) {
    const s = store.getState()
    if (s.users.some((u) => u.email.toLowerCase() === data.email.trim().toLowerCase())) throw new Error('A user with this email already exists.')
    const seq = Math.max(...s.faculty.map((f) => +f.id.slice(1))) + 1
    const dep = s.departments.find((d) => d.id === data.departmentId)
    const [firstName, ...rest] = data.name.replace(/^Dr\.?\s*/i, '').trim().split(/\s+/)
    const f = {
      id: `F${String(seq).padStart(3, '0')}`, employeeId: data.employeeId || `KIMS-${dep?.code ?? 'GEN'}-${String(500 + seq).padStart(4, '0')}`,
      title: 'Dr.', firstName, lastName: rest.join(' '),
      subjectIds: [], batchIds: [], qualifications: [], languages: ['English'], photo: null, status: 'Active', country: 'India',
      ...data, name: `Dr. ${data.name.replace(/^Dr\.?\s*/i, '').trim()}`,
    }
    insert('faculty', f)
    insert('users', { id: `U-${f.id}`, email: f.email.toLowerCase(), password: DEMO_PASSWORDS.faculty, role: 'Faculty', refType: 'faculty', refId: f.id, name: f.name, status: 'Active' })
    logActivity('Faculty', 'Created', `${f.name} (${f.employeeId})`)
    return { faculty: f, password: DEMO_PASSWORDS.faculty }
  },
  async updateFaculty(id, data) {
    const prev = store.getState().faculty.find((f) => f.id === id)
    patch('faculty', id, data)
    if (data.email || data.status || data.name) patch('users', `U-${id}`, { ...(data.email ? { email: data.email } : {}), ...(data.name ? { name: data.name } : {}), ...(data.status ? { status: data.status === 'Active' ? 'Active' : 'Inactive' } : {}) })
    logActivity('Faculty', 'Updated', prev.name)
    return true
  },
  async assign(id, { subjectIds, batchIds, departmentId }) {
    const s = store.getState()
    const f = s.faculty.find((x) => x.id === id)
    patch('faculty', id, { ...(subjectIds ? { subjectIds } : {}), ...(batchIds ? { batchIds } : {}), ...(departmentId ? { departmentId } : {}) })
    if (subjectIds) store.update((st) => ({ subjects: st.subjects.map((sub) => ({ ...sub, facultyIds: subjectIds.includes(sub.id) ? [...new Set([...sub.facultyIds, id])] : sub.facultyIds.filter((x) => x !== id) })) }))
    logActivity('Faculty', 'Assigned', `${f.name}: ${subjectIds?.length ?? f.subjectIds.length} subjects, ${batchIds?.length ?? f.batchIds.length} batches`)
    notify({ title: 'Teaching assignment updated', text: 'Your subjects and batches were updated by the administration.', link: '/schedule', audience: { userIds: [`U-${id}`] } })
    return true
  },
  // Profile edits from the faculty themselves: contact fields apply immediately, official fields go for approval
  async requestProfileChange(id, contact, official) {
    if (Object.keys(contact).length) patch('faculty', id, contact)
    if (Object.keys(official).length) {
      patch('faculty', id, { pendingChanges: { ...official, requestedAt: new Date().toISOString() } })
      notify({ title: 'Profile change request', text: `${store.getState().faculty.find((f) => f.id === id).name} requested changes to official details.`, link: `/admin/faculty/${id}`, audience: { roles: ['Super Admin', 'Admin'] } })
    }
    logActivity('Faculty', 'Profile edited', id)
    return true
  },
  async resolveProfileChange(id, approve) {
    const f = store.getState().faculty.find((x) => x.id === id)
    const { requestedAt, ...changes } = f.pendingChanges ?? {}
    void requestedAt
    patch('faculty', id, { ...(approve ? changes : {}), pendingChanges: null })
    notify({ title: approve ? 'Profile change approved' : 'Profile change declined', text: 'Your request to update official details was reviewed.', link: '/profile', audience: { userIds: [`U-${id}`] } })
    logActivity('Faculty', approve ? 'Approved profile change' : 'Declined profile change', f.name)
    return true
  },
}
