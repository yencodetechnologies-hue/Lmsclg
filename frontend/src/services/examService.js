import { store, insert, patch, removeItem, ok } from './store.js'
import { logActivity, currentSession } from './activityService.js'
import { notify } from './notificationService.js'
import { fmtDate, uid } from '../lib/utils.js'

export const examService = {
  getExams: () => ok(store.getState().exams),
  async createExam(d) {
    const session = currentSession()
    const item = { id: uid('EX'), status: 'Scheduled', start: '10:00', duration: 120, venue: 'Examination Hall A', instructions: '', createdBy: session?.refId ?? session?.userId, ...d, maxMarks: +d.maxMarks, passMarks: +d.passMarks }
    insert('exams', item)
    logActivity('Examinations', 'Created', `${item.name} on ${fmtDate(item.date)}`)
    notify({ title: 'Examination scheduled', text: `${item.name} on ${fmtDate(item.date)} at ${item.start}.`, link: '/student/examinations', audience: { batchIds: item.batchIds } })
    return item
  },
  async updateExam(id, d) { patch('exams', id, { ...d, ...(d.maxMarks ? { maxMarks: +d.maxMarks } : {}), ...(d.passMarks ? { passMarks: +d.passMarks } : {}) }); logActivity('Examinations', 'Updated', d.name ?? id); return true },
  async deleteExam(id) { const e = store.getState().exams.find((x) => x.id === id); removeItem('exams', id); store.update((s) => ({ results: s.results.filter((r) => r.examId !== id) })); logActivity('Examinations', 'Deleted', e?.name); return true },
  // marks: { studentId: { marks, remarks } }
  async enterMarks(examId, marks) {
    const e = store.getState().exams.find((x) => x.id === examId)
    if (e.status === 'Published') throw new Error('Results are published. Unpublish before changing marks.')
    store.update((s) => {
      const keep = s.results.filter((r) => r.examId !== examId || !(r.studentId in marks))
      const fresh = Object.entries(marks).filter(([, v]) => v.marks !== '' && v.marks != null).map(([studentId, v]) => ({ id: `${examId}-${studentId}`, examId, studentId, marks: Math.min(+v.marks, e.maxMarks), remarks: v.remarks ?? '' }))
      return { results: [...keep, ...fresh] }
    })
    if (e.status === 'Scheduled') patch('exams', examId, { status: 'Completed' })
    logActivity('Results', 'Marks entered', `${e.name} · ${Object.keys(marks).length} students`)
    return true
  },
  async importMarks(examId, rows) {
    const s = store.getState()
    const marks = {}, errors = []
    rows.forEach((r, i) => {
      const st = s.students.find((x) => x.roll === r.roll || x.studentId === r.studentId || x.studentId === r.roll)
      if (!st || r.marks === undefined || isNaN(+r.marks)) errors.push(`Row ${i + 2}: unknown student or invalid marks`)
      else marks[st.id] = { marks: +r.marks, remarks: r.remarks ?? '' }
    })
    await examService.enterMarks(examId, marks)
    return { imported: Object.keys(marks).length, errors }
  },
  async publish(examId, publish = true) {
    const e = store.getState().exams.find((x) => x.id === examId)
    patch('exams', examId, { status: publish ? 'Published' : 'Completed', publishedAt: publish ? new Date().toISOString() : null })
    logActivity('Results', publish ? 'Published' : 'Unpublished', e.name)
    if (publish) notify({ title: 'Results published', text: `Results for ${e.name} are now available.`, link: '/student/results', audience: { batchIds: e.batchIds } })
    return true
  },
  async requestPublish(examId) {
    const e = store.getState().exams.find((x) => x.id === examId)
    patch('exams', examId, { publishRequested: true })
    notify({ title: 'Results awaiting publication', text: `${e.name} results are ready for review and publishing.`, link: '/admin/results', audience: { roles: ['Super Admin', 'Admin', 'Principal'] } })
    logActivity('Results', 'Requested publish', e.name)
    return true
  },
}
