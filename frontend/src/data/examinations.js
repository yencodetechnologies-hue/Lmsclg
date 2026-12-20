import { addDays, rng, today, ymd } from '../lib/utils.js'

export const EXAM_CATEGORIES = ['Internal Assessment', 'Theory Examination', 'Practical Examination', 'Viva', 'Model Examination', 'University Examination', 'Clinical Assessment']

export function buildExams(subjects, batches, faculty, students) {
  const t = today(), d = (n) => ymd(addDays(t, n))
  const phaseBatch = Object.fromEntries(batches.map((b) => [b.phase, b.id]))
  const exams = [], results = []
  const facOf = (sub) => faculty.find((f) => f.departmentId === sub.departmentId)?.id
  const add = (e) => exams.push({ start: '10:00', duration: 120, passMarks: Math.round(e.maxMarks * 0.5), instructions: 'Bring your ID card. Reach the hall 15 minutes early. Mobile phones are not allowed.', venue: 'Examination Hall A', createdBy: e.examinerIds[0], ...e })
  const ped = subjects.find((s) => s.id === 'sub-ped')
  add({ id: 'EX-101', name: 'Pediatrics Internal Assessment 1', category: 'Internal Assessment', subjectId: ped.id, batchIds: ['b-23'], date: d(-40), maxMarks: 50, examinerIds: ['F001'], status: 'Published' })
  add({ id: 'EX-102', name: 'Pediatrics Practical — Case Presentation', category: 'Practical Examination', subjectId: ped.id, batchIds: ['b-23'], date: d(-18), maxMarks: 40, examinerIds: ['F001', 'F002'], status: 'Published' })
  add({ id: 'EX-103', name: 'Pediatrics Viva Voce', category: 'Viva', subjectId: ped.id, batchIds: ['b-23'], date: d(-5), maxMarks: 20, examinerIds: ['F001'], status: 'Completed' })
  add({ id: 'EX-104', name: 'Pediatrics Theory — Model Examination', category: 'Model Examination', subjectId: ped.id, batchIds: ['b-23'], date: d(9), maxMarks: 100, examinerIds: ['F001'], status: 'Scheduled' })
  subjects.filter((s) => s.id !== 'sub-ped').forEach((s, i) => {
    const b = phaseBatch[s.phase]
    add({ id: `EX-${201 + i}`, name: `${s.name} Internal Assessment 1`, category: 'Internal Assessment', subjectId: s.id, batchIds: [b], date: d(-30 - (i % 10)), maxMarks: 50, examinerIds: [facOf(s)], status: 'Published' })
    if (i % 3 === 0) add({ id: `EX-${301 + i}`, name: `${s.name} Theory Examination`, category: 'Theory Examination', subjectId: s.id, batchIds: [b], date: d(5 + i), maxMarks: 100, examinerIds: [facOf(s)], status: 'Scheduled' })
  })
  const r = rng(31)
  exams.filter((e) => e.status !== 'Scheduled').forEach((e) => {
    students.filter((s) => e.batchIds.includes(s.batchId)).forEach((s) => {
      const base = 0.45 + r() * 0.5
      results.push({ id: `${e.id}-${s.id}`, examId: e.id, studentId: s.id, marks: Math.round(e.maxMarks * base), remarks: base > 0.85 ? 'Excellent' : base < 0.5 ? 'Needs improvement' : '' })
    })
  })
  return { exams, results }
}

export function gradeFor(p) {
  return p >= 90 ? 'O' : p >= 80 ? 'A+' : p >= 70 ? 'A' : p >= 60 ? 'B+' : p >= 50 ? 'B' : 'F'
}
