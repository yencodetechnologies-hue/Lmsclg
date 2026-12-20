// Report definitions shared by the admin and faculty Reports pages.
// Each report returns { columns, rows } so it can be shown, printed or exported as CSV.
import { store } from './store.js'
import { attendanceStats, courseProgress, examSummary, facultyScope, feeStatus, learningStats, maps, resultRows } from '../lib/selectors.js'
import { fmtDate, hm, inr } from '../lib/utils.js'

const c = (key, label, value) => ({ key, label, value })

export const REPORTS = [
  { id: 'enrollment', name: 'Student enrollment', module: 'students', admin: true },
  { id: 'faculty', name: 'Faculty information', module: 'faculty', admin: true },
  { id: 'departments', name: 'Department performance', module: 'departments', admin: true },
  { id: 'attendance', name: 'Attendance summary', module: 'attendance' },
  { id: 'absenteeism', name: 'Absenteeism (below threshold)', module: 'attendance' },
  { id: 'academic', name: 'Student academic performance', module: 'results' },
  { id: 'exams', name: 'Examination results', module: 'examinations' },
  { id: 'courses', name: 'Course completion', module: 'courses' },
  { id: 'learning', name: 'Learning progress', module: 'learning' },
  { id: 'workload', name: 'Faculty workload', module: 'faculty', admin: true },
  { id: 'leaves', name: 'Leave records', module: 'leaves' },
  { id: 'fees', name: 'Fee collection', module: 'fees', admin: true },
]

// scope: { facultyId } limits rows to that faculty's students/courses
export function buildReport(id, scope = {}) {
  const s = store.getState()
  const M = maps(s), att = attendanceStats(s), ls = learningStats(s), fees = feeStatus(s)
  const fsc = scope.facultyId ? facultyScope(s, scope.facultyId) : null
  const students = fsc ? fsc.students : s.students
  const batch = (st) => M.batches[st.batchId]?.code
  switch (id) {
    case 'enrollment': return { columns: [c('studentId', 'Student ID'), c('roll', 'Roll no'), c('name', 'Name'), c('batch', 'Batch', batch), c('phase', 'Phase'), c('gender', 'Gender'), c('admissionDate', 'Admitted'), c('status', 'Status')], rows: students }
    case 'faculty': return { columns: [c('employeeId', 'Employee ID'), c('name', 'Name'), c('designation', 'Designation'), c('dep', 'Department', (f) => M.departments[f.departmentId]?.name), c('email', 'Email'), c('mobile', 'Mobile'), c('joiningDate', 'Joined'), c('status', 'Status')], rows: s.faculty }
    case 'departments': return { columns: [c('name', 'Department'), c('hod', 'HOD', (d) => M.faculty[d.hodId]?.name ?? '—'), c('fac', 'Faculty', (d) => s.faculty.filter((f) => f.departmentId === d.id).length), c('subjects', 'Subjects', (d) => s.subjects.filter((x) => x.departmentId === d.id).length), c('pass', 'Avg exam score %', (d) => { const ex = s.exams.filter((e) => M.subjects[e.subjectId]?.departmentId === d.id && e.status === 'Published'); return ex.length ? (ex.reduce((a, e) => a + examSummary(s, e.id).avg, 0) / ex.length).toFixed(1) : '—' }), c('status', 'Status')], rows: s.departments }
    case 'attendance': return { columns: [c('roll', 'Roll no'), c('name', 'Name'), c('batch', 'Batch', batch), c('total', 'Classes', (x) => att[x.id].total), c('present', 'Present', (x) => att[x.id].present), c('absent', 'Absent', (x) => att[x.id].absent), c('od', 'OD', (x) => att[x.id].od), c('leave', 'Leave', (x) => att[x.id].leave), c('pct', 'Attendance %', (x) => att[x.id].pct)], rows: students }
    case 'absenteeism': return { columns: [c('roll', 'Roll no'), c('name', 'Name'), c('batch', 'Batch', batch), c('absent', 'Absent', (x) => att[x.id].absent), c('pct', 'Attendance %', (x) => att[x.id].pct), c('mobile', 'Mobile'), c('guardianPhone', 'Guardian phone')], rows: students.filter((x) => att[x.id].pct < s.settings.attendanceThreshold).sort((a, b) => att[a.id].pct - att[b.id].pct) }
    case 'academic': {
      const avg = {}
      s.results.forEach((r) => { const e = M.exams[r.examId]; if (e?.status !== 'Published') return; (avg[r.studentId] ??= []).push((r.marks / e.maxMarks) * 100) })
      return { columns: [c('roll', 'Roll no'), c('name', 'Name'), c('batch', 'Batch', batch), c('exams', 'Exams', (x) => avg[x.id]?.length ?? 0), c('avg', 'Average %', (x) => (avg[x.id] ? (avg[x.id].reduce((a, b) => a + b, 0) / avg[x.id].length).toFixed(1) : '—'))], rows: students }
    }
    case 'exams': {
      const exams = s.exams.filter((e) => e.status !== 'Scheduled' && (!fsc || fsc.subjectIds.includes(e.subjectId)))
      return { columns: [c('name', 'Examination'), c('category', 'Category'), c('subject', 'Subject', (e) => M.subjects[e.subjectId]?.name), c('date', 'Date', (e) => fmtDate(e.date)), c('status', 'Status'), c('count', 'Students', (e) => examSummary(s, e.id).count), c('avg', 'Average %', (e) => examSummary(s, e.id).avg), c('pass', 'Pass rate %', (e) => examSummary(s, e.id).passRate)], rows: exams }
    }
    case 'courses': return { columns: [c('name', 'Course'), c('batch', 'Batch', (x) => x.batchIds.map((b) => M.batches[b]?.code).join(', ')), c('faculty', 'Faculty', (x) => M.faculty[x.facultyId]?.name), c('students', 'Students', (x) => courseProgress(s, x.id).total), c('completed', 'Completed', (x) => courseProgress(s, x.id).completed), c('inProgress', 'In progress', (x) => courseProgress(s, x.id).inProgress), c('notStarted', 'Not started', (x) => courseProgress(s, x.id).notStarted)], rows: fsc ? fsc.courses : s.courses }
    case 'learning': return { columns: [c('roll', 'Roll no'), c('name', 'Name'), c('batch', 'Batch', batch), c('done', 'Materials done', (x) => `${ls[x.id].done}/${ls[x.id].total}`), c('pct', 'Completion %', (x) => ls[x.id].pct), c('time', 'Time spent', (x) => hm(ls[x.id].minutes)), c('status', 'Status', (x) => ls[x.id].status)], rows: students }
    case 'workload': return { columns: [c('name', 'Faculty'), c('dep', 'Department', (f) => M.departments[f.departmentId]?.name), c('classes', 'Weekly classes', (f) => s.timetable.filter((t) => t.facultyId === f.id && t.status !== 'Archived').reduce((a, t) => a + (t.days.length || 1), 0)), c('hours', 'Weekly hours', (f) => (s.timetable.filter((t) => t.facultyId === f.id && t.status !== 'Archived').reduce((a, t) => { const [h1, m1] = t.start.split(':').map(Number); const [h2, m2] = t.end.split(':').map(Number); return a + ((h2 * 60 + m2 - h1 * 60 - m1) / 60) * (t.days.length || 1) }, 0)).toFixed(1)), c('batches', 'Batches', (f) => f.batchIds.length), c('subjects', 'Subjects', (f) => f.subjectIds.map((x) => M.subjects[x]?.name).join(', '))], rows: s.faculty }
    case 'leaves': {
      const rows = s.leaves.filter((l) => !fsc || (l.applicantType === 'student' && fsc.studentIds.has(l.applicantId)) || l.applicantId === scope.facultyId)
      const who = (l) => (l.applicantType === 'student' ? M.students[l.applicantId]?.name : M.faculty[l.applicantId]?.name)
      return { columns: [c('id', 'ID'), c('who', 'Applicant', who), c('applicantType', 'Role'), c('type', 'Type'), c('from', 'From', (l) => fmtDate(l.from)), c('to', 'To', (l) => fmtDate(l.to)), c('reason', 'Reason'), c('status', 'Status')], rows }
    }
    case 'fees': return { columns: [c('studentId', 'Student ID'), c('name', 'Name'), c('batch', 'Batch', batch), c('due', 'Fee due', (x) => inr(fees[x.id].due)), c('paid', 'Paid', (x) => inr(fees[x.id].paid)), c('balance', 'Balance', (x) => inr(fees[x.id].balance)), c('status', 'Fee status', (x) => fees[x.id].status)], rows: s.students }
    default: return { columns: [], rows: [] }
  }
}
export const reportService = { REPORTS, buildReport, getRows: (id, scope) => Promise.resolve(buildReport(id, scope)), resultRows }
