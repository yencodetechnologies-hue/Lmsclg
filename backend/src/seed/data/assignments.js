import { addDays, rng, today, ymd } from '../lib/utils.js'

export function buildAssignments(students) {
  const t = today(), d = (n) => ymd(addDays(t, n))
  const assignments = [
    { id: 'AS-1', title: 'Case write-up: Bronchiolitis', courseId: 'crs-ped', subjectId: 'sub-ped', batchIds: ['b-23'], facultyId: 'F001', instructions: 'Write a structured case record of a child with bronchiolitis seen during your posting: history, examination, differential diagnosis and management plan. 1500 words maximum.', dueDate: d(-6), maxMarks: 20, allowResubmit: false, createdAt: d(-20) },
    { id: 'AS-2', title: 'Growth chart plotting exercise', courseId: 'crs-ped', subjectId: 'sub-ped', batchIds: ['b-23'], facultyId: 'F001', instructions: 'Plot the given anthropometric data on WHO growth charts and interpret the growth pattern for each child.', dueDate: d(4), maxMarks: 10, allowResubmit: true, createdAt: d(-3) },
    { id: 'AS-3', title: 'Immunization schedule quiz', courseId: 'crs-ped', subjectId: 'sub-ped', batchIds: ['b-23'], facultyId: 'F001', instructions: 'Answer the 10 questions on the National Immunization Schedule and catch-up vaccination.', dueDate: d(10), maxMarks: 10, allowResubmit: true, createdAt: d(-1) },
    { id: 'AS-4', title: 'Community survey report', courseId: 'crs-com', subjectId: 'sub-com', batchIds: ['b-23'], facultyId: 'F012', instructions: 'Submit your family health survey report with tables and interpretation.', dueDate: d(7), maxMarks: 25, allowResubmit: false, createdAt: d(-8) },
  ]
  const r = rng(9)
  const subs = []
  students.filter((s) => s.batchId === 'b-23').forEach((s, i) => {
    if (i === 0 || r() < 0.8) subs.push({ id: `SUB-1-${s.id}`, assignmentId: 'AS-1', studentId: s.id, status: 'Evaluated', fileName: `bronchiolitis-${s.roll}.pdf`, text: '', submittedAt: `${d(-7)}T20:00:00`, marks: 12 + Math.floor(r() * 8), feedback: i === 0 ? 'Well-structured history. Add oxygen saturation trends to the management section.' : 'Good work.' })
    if (i === 0 || r() < 0.35) subs.push({ id: `SUB-2-${s.id}`, assignmentId: 'AS-2', studentId: s.id, status: i === 0 ? 'In Progress' : 'Submitted', fileName: i === 0 ? '' : `growth-${s.roll}.pdf`, text: '', submittedAt: i === 0 ? null : `${d(-1)}T19:00:00`, marks: null, feedback: '' })
  })
  return { assignments, submissions: subs }
}
