import { store, patch, ok } from './store.js'
import { logActivity, currentSession } from './activityService.js'
import { notify } from './notificationService.js'
import { fmtDate, uid } from '../lib/utils.js'

export const STATUS = { P: 'Present', A: 'Absent', O: 'On Duty', L: 'Approved Leave', T: 'Late' }

export const attendanceService = {
  getAttendance(filters = {}) {
    return ok(store.getState().attendance.filter((r) => (!filters.batchId || r.batchId === filters.batchId) && (!filters.facultyId || r.facultyId === filters.facultyId) && (!filters.subjectId || r.subjectId === filters.subjectId) && (!filters.from || r.date >= filters.from) && (!filters.to || r.date <= filters.to)))
  },
  getRecord: (key) => store.getState().attendance.find((r) => r.sessionKey === key),
  // marks: { studentId: 'P'|'A'|'O'|'L'|'T' } for the whole roster
  async markAttendance(occ, marks) {
    const exceptions = Object.fromEntries(Object.entries(marks).filter(([, v]) => v && v !== 'P'))
    const session = currentSession()
    const existing = store.getState().attendance.find((r) => r.sessionKey === occ.key)
    const rec = { id: occ.key, sessionKey: occ.key, templateId: occ.templateId, date: occ.date, batchId: occ.batchId, subjectId: occ.subjectId, facultyId: occ.facultyId, marks: exceptions, savedBy: session?.refId ?? session?.userId, savedAt: new Date().toISOString(), history: existing?.history ?? [] }
    if (existing) rec.history = [...rec.history, { at: rec.savedAt, by: session?.name, change: 'Attendance re-saved' }]
    store.update((s) => ({ attendance: existing ? s.attendance.map((r) => (r.id === existing.id ? rec : r)) : [rec, ...s.attendance] }))
    const absent = Object.entries(exceptions).filter(([, v]) => v === 'A').map(([k]) => k)
    logActivity('Attendance', existing ? 'Updated' : 'Marked', `${occ.title} · ${fmtDate(occ.date)} · ${absent.length} absent`)
    if (absent.length) notify({ title: 'Marked absent', text: `You were marked absent for ${occ.title} on ${fmtDate(occ.date)}. If this is wrong, raise a correction request.`, link: '/student/attendance', audience: { userIds: absent.map((id) => `U-${id}`) } })
    return rec
  },
  // Admin/faculty correction of a single student with an audit trail
  async correct(recordId, studentId, code, reason) {
    const session = currentSession()
    const rec = store.getState().attendance.find((r) => r.id === recordId)
    const before = rec.marks[studentId] ?? 'P'
    const marks = { ...rec.marks }
    if (code === 'P') delete marks[studentId]; else marks[studentId] = code
    patch('attendance', recordId, { marks, history: [...rec.history, { at: new Date().toISOString(), by: session?.name, studentId, from: before, to: code, reason }] })
    logActivity('Attendance', 'Corrected', `${studentId}: ${STATUS[before]} → ${STATUS[code]} (${reason})`)
    notify({ title: 'Attendance corrected', text: `Your attendance on ${fmtDate(rec.date)} was changed to ${STATUS[code]}.`, link: '/student/attendance', audience: { userIds: [`U-${studentId}`] } })
    return true
  },
  async requestCorrection(studentId, recordId, reason) {
    const rec = store.getState().attendance.find((r) => r.id === recordId)
    const item = { id: uid('CR'), studentId, recordId, date: rec.date, facultyId: rec.facultyId, reason, status: 'Pending', at: new Date().toISOString() }
    store.update((s) => ({ correctionRequests: [item, ...s.correctionRequests] }))
    notify({ title: 'Attendance correction request', text: `A student asked to correct attendance for ${fmtDate(rec.date)}.`, link: '/attendance', audience: { userIds: [`U-${rec.facultyId}`] } })
    logActivity('Attendance', 'Correction requested', `${studentId} · ${rec.date}`)
    return item
  },
  async resolveCorrection(id, approve, newCode = 'P') {
    const req = store.getState().correctionRequests.find((r) => r.id === id)
    if (approve) await attendanceService.correct(req.recordId, req.studentId, newCode, `Correction request: ${req.reason}`)
    store.update((s) => ({ correctionRequests: s.correctionRequests.map((r) => (r.id === id ? { ...r, status: approve ? 'Approved' : 'Rejected' } : r)) }))
    if (!approve) notify({ title: 'Correction request declined', text: `Your attendance correction for ${fmtDate(req.date)} was declined.`, link: '/student/attendance', audience: { userIds: [`U-${req.studentId}`] } })
    return true
  },
}
