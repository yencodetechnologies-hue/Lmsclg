// Server-side reports (JSON). The web app also renders these locally from the same data.
import { db } from '../db/index.js'

export const REPORTS = [
  { id: 'enrollment', name: 'Student enrollment' }, { id: 'attendance', name: 'Attendance summary' }, { id: 'exams', name: 'Examination results' },
  { id: 'leaves', name: 'Leave records' }, { id: 'fees', name: 'Fee collection' }, { id: 'workload', name: 'Faculty workload' },
]
const pct = (a, b) => (b ? Math.round((a / b) * 1000) / 10 : 0)

export async function buildReport(id) {
  const [students, batches] = await Promise.all([db.all('students'), db.all('batches')])
  const B = Object.fromEntries(batches.map((b) => [b.id, b.code]))
  switch (id) {
    case 'enrollment':
      return { columns: ['studentId', 'roll', 'name', 'batch', 'phase', 'status'], rows: students.map((s) => ({ studentId: s.studentId, roll: s.roll, name: s.name, batch: B[s.batchId], phase: s.phase, status: s.status })) }
    case 'attendance': {
      const recs = await db.all('attendance'), stats = {}
      const byBatch = {}; students.forEach((s) => { if (s.status === 'Active') (byBatch[s.batchId] ??= []).push(s.id); stats[s.id] = { total: 0, present: 0, absent: 0, leave: 0 } })
      recs.forEach((r) => (byBatch[r.batchId] ?? []).forEach((sid) => { const o = stats[sid], m = r.marks[sid]; o.total++; if (!m || m === 'O' || m === 'T') o.present++; else if (m === 'A') o.absent++; else if (m === 'L') o.leave++ }))
      return { columns: ['roll', 'name', 'batch', 'classes', 'present', 'absent', 'leave', 'attendancePct'], rows: students.map((s) => ({ roll: s.roll, name: s.name, batch: B[s.batchId], classes: stats[s.id].total, present: stats[s.id].present, absent: stats[s.id].absent, leave: stats[s.id].leave, attendancePct: pct(stats[s.id].present, stats[s.id].total - stats[s.id].leave) })) }
    }
    case 'exams': {
      const [exams, results] = await Promise.all([db.all('exams'), db.all('results')])
      return { columns: ['name', 'category', 'date', 'status', 'students', 'averagePct', 'passRatePct'], rows: exams.map((e) => { const r = results.filter((x) => x.examId === e.id); return { name: e.name, category: e.category, date: e.date, status: e.status, students: r.length, averagePct: r.length ? pct(r.reduce((a, x) => a + x.marks, 0), r.length * e.maxMarks) : 0, passRatePct: pct(r.filter((x) => x.marks >= e.passMarks).length, r.length) } }) }
    }
    case 'leaves': return { columns: ['id', 'applicantType', 'applicantId', 'type', 'from', 'to', 'status', 'reason'], rows: (await db.all('leaves')).map(({ id, applicantType, applicantId, type, from, to, status, reason }) => ({ id, applicantType, applicantId, type, from, to, status, reason })) }
    case 'fees': {
      const [structures, payments] = await Promise.all([db.all('feeStructures'), db.all('payments')])
      const due = Object.fromEntries(structures.map((f) => [f.batchId, f.components.reduce((a, c) => a + +c.amount, 0)]))
      const paid = {}; payments.forEach((p) => (paid[p.studentId] = (paid[p.studentId] ?? 0) + p.amount))
      return { columns: ['studentId', 'name', 'batch', 'due', 'paid', 'balance'], rows: students.map((s) => ({ studentId: s.studentId, name: s.name, batch: B[s.batchId], due: due[s.batchId] ?? 0, paid: paid[s.id] ?? 0, balance: Math.max(0, (due[s.batchId] ?? 0) - (paid[s.id] ?? 0)) })) }
    }
    case 'workload': {
      const [faculty, tt] = await Promise.all([db.all('faculty'), db.all('timetable')])
      return { columns: ['employeeId', 'name', 'weeklyClasses'], rows: faculty.map((f) => ({ employeeId: f.employeeId, name: f.name, weeklyClasses: tt.filter((t) => t.facultyId === f.id && t.status !== 'Archived').reduce((a, t) => a + (t.days.length || 1), 0) })) }
    }
    default: { const e = new Error('Unknown report'); e.status = 404; throw e }
  }
}
