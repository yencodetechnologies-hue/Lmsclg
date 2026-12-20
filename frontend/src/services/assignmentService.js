import { store, insert, patch, removeItem, ok } from './store.js'
import { logActivity, currentSession } from './activityService.js'
import { notify } from './notificationService.js'
import { fmtDate, uid, ymd } from '../lib/utils.js'

export const assignmentService = {
  getAssignments: () => ok(store.getState().assignments),
  async create(d) {
    const session = currentSession()
    const item = { id: uid('AS'), facultyId: session?.refId, createdAt: ymd(new Date()), allowResubmit: false, ...d, maxMarks: +d.maxMarks }
    insert('assignments', item)
    logActivity('Assignments', 'Created', item.title)
    notify({ title: 'New assignment', text: `${item.title} — due ${fmtDate(item.dueDate)}.`, link: '/student/assignments', audience: { batchIds: item.batchIds } })
    return item
  },
  async update(id, d) { patch('assignments', id, d); return true },
  async remove(id) { removeItem('assignments', id); store.update((s) => ({ submissions: s.submissions.filter((x) => x.assignmentId !== id) })); return true },
  async saveSubmission(assignmentId, studentId, { fileName, text }, submit) {
    const s = store.getState()
    const a = s.assignments.find((x) => x.id === assignmentId)
    const existing = s.submissions.find((x) => x.assignmentId === assignmentId && x.studentId === studentId)
    if (existing && ['Evaluated', 'Submitted', 'Under Review'].includes(existing.status) && !a.allowResubmit) throw new Error('Resubmission is not allowed for this assignment.')
    const item = { id: existing?.id ?? uid('SUB'), assignmentId, studentId, fileName: fileName ?? existing?.fileName ?? '', text: text ?? existing?.text ?? '', status: submit ? 'Submitted' : 'In Progress', submittedAt: submit ? new Date().toISOString() : existing?.submittedAt ?? null, marks: null, feedback: '', attempts: (existing?.attempts ?? 0) + (submit ? 1 : 0) }
    store.update((st) => ({ submissions: existing ? st.submissions.map((x) => (x.id === existing.id ? item : x)) : [item, ...st.submissions] }))
    if (submit) { logActivity('Assignments', 'Submitted', a.title); notify({ title: 'Assignment submitted', text: `${s.students.find((x) => x.id === studentId)?.name} submitted ${a.title}.`, link: '/assignments', audience: { userIds: [`U-${a.facultyId}`] } }) }
    return item
  },
  async markUnderReview(subId) { patch('submissions', subId, { status: 'Under Review' }); return true },
  async evaluate(subId, marks, feedback) {
    const sub = store.getState().submissions.find((x) => x.id === subId)
    const a = store.getState().assignments.find((x) => x.id === sub.assignmentId)
    patch('submissions', subId, { status: 'Evaluated', marks: Math.min(+marks, a.maxMarks), feedback, evaluatedAt: new Date().toISOString() })
    logActivity('Assignments', 'Evaluated', `${a.title} · ${sub.studentId}`)
    notify({ title: 'Assignment evaluated', text: `${a.title}: ${marks}/${a.maxMarks}.`, link: '/student/assignments', audience: { userIds: [`U-${sub.studentId}`] } })
    return true
  },
}
