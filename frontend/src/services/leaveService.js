import { store, insert, patch, ok } from './store.js'
import { logActivity, currentSession } from './activityService.js'
import { notify } from './notificationService.js'
import { fmtDate, uid } from '../lib/utils.js'

const label = (l) => `${fmtDate(l.from)}${l.to !== l.from ? ' – ' + fmtDate(l.to) : ''}`
const applicantUser = (l) => `U-${l.applicantId}`

export const leaveService = {
  getLeaves: (filters = {}) => ok(store.getState().leaves.filter((l) => (!filters.status || l.status === filters.status) && (!filters.applicantType || l.applicantType === filters.applicantType))),
  async applyLeave({ applicantType, applicantId, type, from, to, reason, document }) {
    if (to < from) throw new Error('End date cannot be before start date.')
    const s = store.getState()
    const st = applicantType === 'student' ? s.students.find((x) => x.id === applicantId) : null
    const item = { id: uid('LV'), applicantType, applicantId, batchId: st?.batchId ?? null, type, from, to, reason, document: document ?? null, status: 'Pending', remarks: [], approverId: null, appliedAt: new Date().toISOString() }
    insert('leaves', item)
    logActivity('Leaves', 'Applied', `${type} leave ${label(item)}`)
    if (st) {
      const teachers = [...new Set(s.timetable.filter((t) => t.batchId === st.batchId && t.status !== 'Archived').map((t) => `U-${t.facultyId}`))]
      notify({ title: 'New leave request', text: `${st.name} (${st.roll}) applied for ${type.toLowerCase()} leave ${label(item)}.`, link: '/leaves', audience: { userIds: teachers } })
    } else notify({ title: 'Faculty leave request', text: `${s.faculty.find((f) => f.id === applicantId)?.name} applied for leave ${label(item)}.`, link: '/admin/leaves', audience: { roles: ['Super Admin', 'Admin', 'Principal'] } })
    return item
  },
  async decide(id, status, remark = '') {
    const session = currentSession()
    const l = store.getState().leaves.find((x) => x.id === id)
    patch('leaves', id, { status, approverId: session?.refId ?? session?.userId, decidedAt: new Date().toISOString(), remarks: remark ? [...l.remarks, { by: session?.refId ?? session?.userId, name: session?.name, text: remark, at: new Date().toISOString() }] : l.remarks })
    // Approved student leave converts absences in that range to Approved Leave
    if (status === 'Approved' && l.applicantType === 'student') {
      store.update((s) => ({ attendance: s.attendance.map((r) => (r.date >= l.from && r.date <= l.to && r.batchId === l.batchId && (r.marks[l.applicantId] === 'A' || !r.marks[l.applicantId]) ? { ...r, marks: { ...r.marks, [l.applicantId]: 'L' } } : r)) }))
    }
    logActivity('Leaves', status, `${l.id} · ${label(l)}${remark ? ' · ' + remark : ''}`)
    notify({ title: `Leave ${status.toLowerCase()}`, text: `Your leave request for ${label(l)} was ${status.toLowerCase()}${remark ? ': ' + remark : '.'}`, link: l.applicantType === 'student' ? '/student/leaves' : '/leaves', audience: { userIds: [applicantUser(l)] } })
    return true
  },
  approveLeave: (id, remark) => leaveService.decide(id, 'Approved', remark),
  rejectLeave: (id, remark) => leaveService.decide(id, 'Rejected', remark),
  requestInfo: (id, remark) => leaveService.decide(id, 'Info Requested', remark),
  async addRemark(id, text) {
    const session = currentSession()
    patch('leaves', id, (l) => ({ remarks: [...l.remarks, { by: session?.refId ?? session?.userId, name: session?.name, text, at: new Date().toISOString() }], status: l.status === 'Info Requested' && session?.role === 'Student' ? 'Pending' : l.status }))
    return true
  },
  async withdraw(id) { patch('leaves', id, { status: 'Cancelled' }); logActivity('Leaves', 'Withdrawn', id); return true },
}
