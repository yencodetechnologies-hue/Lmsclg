// Derived data shared by all portals. Results are cached per state object,
// so they recompute only after a change.
import { gradeFor } from '../data/examinations.js'
import { occurrencesBetween, occurrencesOn } from './schedule.js'
import { addDays, pct, today, toMins, nowMins, ymd } from './utils.js'

const caches = new Map()
function memo(name, fn) {
  return (state, ...args) => {
    let c = caches.get(name)
    if (!c || c.state !== state) { c = { state, map: new Map() }; caches.set(name, c) }
    const k = JSON.stringify(args)
    if (!c.map.has(k)) c.map.set(k, fn(state, ...args))
    return c.map.get(k)
  }
}

export const maps = memo('maps', (s) => ({
  students: Object.fromEntries(s.students.map((x) => [x.id, x])),
  faculty: Object.fromEntries(s.faculty.map((x) => [x.id, x])),
  subjects: Object.fromEntries(s.subjects.map((x) => [x.id, x])),
  batches: Object.fromEntries(s.batches.map((x) => [x.id, x])),
  departments: Object.fromEntries(s.departments.map((x) => [x.id, x])),
  courses: Object.fromEntries(s.courses.map((x) => [x.id, x])),
  users: Object.fromEntries(s.users.map((x) => [x.id, x])),
  exams: Object.fromEntries(s.exams.map((x) => [x.id, x])),
}))

export const studentsByBatch = memo('sbb', (s) => {
  const out = {}
  s.students.forEach((x) => { if (x.status === 'Active') (out[x.batchId] ??= []).push(x) })
  return out
})

/* ---------- attendance ---------- */
export const attendanceStats = memo('att', (s) => {
  const byBatch = studentsByBatch(s)
  const out = {}
  const blank = () => ({ total: 0, present: 0, absent: 0, od: 0, leave: 0, late: 0 })
  s.students.forEach((x) => (out[x.id] = blank()))
  for (const r of s.attendance) {
    for (const st of byBatch[r.batchId] ?? []) {
      const o = out[st.id]; const m = r.marks[st.id]
      o.total++
      if (!m) o.present++
      else if (m === 'A') o.absent++
      else if (m === 'O') { o.od++; o.present++ }
      else if (m === 'L') o.leave++
      else if (m === 'T') { o.late++; o.present++ }
    }
  }
  Object.values(out).forEach((o) => (o.pct = pct(o.present, o.total - o.leave)))
  return out
})

export const studentAttendanceRows = memo('sar', (s, studentId) => {
  const st = maps(s).students[studentId]
  return s.attendance.filter((r) => r.batchId === st?.batchId).map((r) => ({ ...r, code: r.marks[studentId] ?? 'P' })).sort((a, b) => (a.date < b.date ? 1 : -1))
})

export const dailyAttendance = memo('daily', (s, days = 30, filter = {}) => {
  const byBatch = studentsByBatch(s)
  const t = today(), out = []
  for (let i = days - 1; i >= 0; i--) {
    const date = ymd(addDays(t, -i))
    let total = 0, present = 0
    s.attendance.forEach((r) => {
      if (r.date !== date) return
      if (filter.batchId && r.batchId !== filter.batchId) return
      if (filter.facultyId && r.facultyId !== filter.facultyId) return
      if (filter.subjectId && r.subjectId !== filter.subjectId) return
      const roster = byBatch[r.batchId] ?? []
      total += roster.length
      present += roster.filter((x) => !r.marks[x.id] || ['O', 'T'].includes(r.marks[x.id])).length
    })
    if (total) out.push({ date, label: date.slice(8) + '/' + date.slice(5, 7), pct: pct(present, total), present, total })
  }
  return out
})

/* ---------- schedule ---------- */
export const occurrencesForDay = (s, day, filter = {}) => occurrencesOn(s.timetable, s.overrides, day).filter((o) =>
  (!filter.facultyId || o.facultyId === filter.facultyId) && (!filter.batchId || o.batchId === filter.batchId) && (!filter.departmentId || maps(s).subjects[o.subjectId]?.departmentId === filter.departmentId))
export const occurrencesRange = (s, from, to, filter = {}) => occurrencesBetween(s.timetable, s.overrides, from, to).filter((o) =>
  (!filter.facultyId || o.facultyId === filter.facultyId) && (!filter.batchId || o.batchId === filter.batchId))

export function occurrenceStatus(o) {
  if (o.sessionStatus === 'Cancelled') return 'Cancelled'
  const t = ymd(today())
  if (o.date < t) return 'Finished'
  if (o.date > t) return 'Upcoming'
  const n = nowMins()
  return n < toMins(o.start) ? 'Upcoming' : n > toMins(o.end) ? 'Finished' : 'Live now'
}

/* ---------- learning ---------- */
export const materialsForBatch = memo('mfb', (s, batchId) => {
  const courseIds = new Set(s.courses.filter((c) => c.status !== 'Archived' && c.batchIds.includes(batchId)).map((c) => c.id))
  return s.materials.filter((m) => courseIds.has(m.courseId) && (!m.batchIds?.length || m.batchIds.includes(batchId)))
})

export const learningStats = memo('ls', (s) => {
  const out = {}
  s.students.forEach((st) => {
    const mats = materialsForBatch(s, st.batchId)
    const prog = s.progress[st.id] ?? {}
    const done = mats.filter((m) => prog[m.id] && !prog[m.id].timeOnly).length
    const minutes = Object.values(prog).reduce((a, v) => a + (v.minutes ?? 0), 0)
    const p = mats.length ? Math.round((done / mats.length) * 10000) / 100 : 0
    const lastAccess = Object.values(prog).reduce((a, v) => (v.at > a ? v.at : a), '')
    out[st.id] = { done, total: mats.length, pct: p, minutes, lastAccess, status: p >= 100 ? 'Completed' : done > 0 ? 'In Progress' : 'Not Started' }
  })
  return out
})

export const courseProgress = memo('cp', (s, courseId) => {
  const c = maps(s).courses[courseId]
  if (!c) return null
  const mats = s.materials.filter((m) => m.courseId === courseId)
  const roster = c.batchIds.flatMap((b) => studentsByBatch(s)[b] ?? [])
  let completed = 0, inProgress = 0, minutes = 0
  roster.forEach((st) => {
    const prog = s.progress[st.id] ?? {}
    const done = mats.filter((m) => prog[m.id] && !prog[m.id].timeOnly).length
    minutes += mats.reduce((a, m) => a + (prog[m.id]?.minutes ?? 0), 0)
    if (mats.length && done === mats.length) completed++
    else if (done) inProgress++
  })
  return { total: roster.length, completed, inProgress, notStarted: roster.length - completed - inProgress, avgMinutes: roster.length ? minutes / roster.length : 0, materials: mats.length }
})

export const chapterProgress = memo('chp', (s, chapterId) => {
  const ch = s.chapters.find((c) => c.id === chapterId)
  const c = maps(s).courses[ch.courseId]
  const mats = s.materials.filter((m) => m.chapterId === chapterId)
  const roster = c.batchIds.flatMap((b) => studentsByBatch(s)[b] ?? [])
  let completed = 0, inProgress = 0, minutes = 0
  roster.forEach((st) => {
    const prog = s.progress[st.id] ?? {}
    const done = mats.filter((m) => prog[m.id] && !prog[m.id].timeOnly).length
    minutes += mats.reduce((a, m) => a + (prog[m.id]?.minutes ?? 0), 0)
    if (mats.length && done === mats.length) completed++
    else if (done) inProgress++
  })
  return { ...ch, total: roster.length, completed, inProgress, notStarted: roster.length - completed - inProgress, avgMinutes: roster.length ? minutes / roster.length : 0 }
})

export const timeTrend = memo('tt', (s, studentIds, days = 30) => {
  const set = studentIds ? new Set(studentIds) : null
  const byDate = {}
  Object.entries(s.progress).forEach(([sid, prog]) => {
    if (set && !set.has(sid)) return
    Object.values(prog).forEach((v) => { byDate[v.at] = (byDate[v.at] ?? 0) + (v.minutes ?? 0) })
  })
  const t = today()
  return Array.from({ length: days }, (_, i) => { const d = addDays(t, -days + 1 + i); return { date: d, minutes: byDate[ymd(d)] ?? 0 } })
})

/* ---------- exams ---------- */
export const resultRows = memo('rr', (s, examId) => {
  const e = maps(s).exams[examId]
  return s.results.filter((r) => r.examId === examId).map((r) => {
    const p = pct(r.marks, e.maxMarks)
    return { ...r, pct: p, grade: gradeFor(p), pass: r.marks >= e.passMarks }
  })
})
export const examSummary = memo('es', (s, examId) => {
  const rows = resultRows(s, examId)
  const avg = rows.length ? rows.reduce((a, r) => a + r.pct, 0) / rows.length : 0
  return { count: rows.length, avg: Math.round(avg * 10) / 10, passRate: pct(rows.filter((r) => r.pass).length, rows.length), top: Math.max(0, ...rows.map((r) => r.pct)) }
})
export const studentResults = memo('sr', (s, studentId, publishedOnly = true) => s.results.filter((r) => r.studentId === studentId).map((r) => {
  const e = maps(s).exams[r.examId]
  if (!e || (publishedOnly && e.status !== 'Published')) return null
  const p = pct(r.marks, e.maxMarks)
  return { ...r, exam: e, pct: p, grade: gradeFor(p), pass: r.marks >= e.passMarks }
}).filter(Boolean).sort((a, b) => (a.exam.date < b.exam.date ? 1 : -1)))

/* ---------- fees ---------- */
export const feeStatus = memo('fee', (s) => {
  const paid = {}
  s.payments.forEach((p) => (paid[p.studentId] = (paid[p.studentId] ?? 0) + p.amount))
  const due = Object.fromEntries(s.feeStructures.map((f) => [f.batchId, f.components.reduce((a, c) => a + +c.amount, 0)]))
  const out = {}
  s.students.forEach((st) => { const d = due[st.batchId] ?? 0, p = paid[st.id] ?? 0; out[st.id] = { due: d, paid: p, balance: Math.max(0, d - p), status: p >= d ? 'Paid' : p > 0 ? 'Partial' : 'Unpaid' } })
  return out
})

/* ---------- people & visibility ---------- */
export const facultyScope = memo('fs', (s, facultyId) => {
  const f = maps(s).faculty[facultyId]
  const tpl = s.timetable.filter((t) => t.facultyId === facultyId && t.status !== 'Archived')
  const batchIds = [...new Set([...(f?.batchIds ?? []), ...tpl.map((t) => t.batchId)])]
  const subjectIds = [...new Set([...(f?.subjectIds ?? []), ...tpl.map((t) => t.subjectId)])]
  const students = batchIds.flatMap((b) => studentsByBatch(s)[b] ?? [])
  return { faculty: f, batchIds, subjectIds, students, studentIds: new Set(students.map((x) => x.id)), courses: s.courses.filter((c) => c.facultyId === facultyId || (subjectIds.includes(c.subjectId) && c.batchIds.some((b) => batchIds.includes(b)))) }
})

export function matchesAudience(aud, user, profile) {
  if (!aud) return false
  if (aud.all) return true
  if (aud.userIds?.includes(user.userId)) return true
  if (aud.roles?.includes(user.role)) {
    if (aud.departmentIds?.length && profile?.departmentId && !aud.departmentIds.includes(profile.departmentId)) return false
    if (aud.batchIds?.length && user.role === 'Student' && !aud.batchIds.includes(profile?.batchId)) return false
    return true
  }
  if (aud.batchIds?.length && user.role === 'Student' && aud.batchIds.includes(profile?.batchId) && !aud.roles) return true
  if (aud.departmentIds?.length && !aud.roles && !aud.batchIds?.length && aud.departmentIds.includes(profile?.departmentId)) return true
  return false
}

export function visibleAnnouncements(s, user, profile) {
  const now = new Date().toISOString()
  const isAdmin = !['Student', 'Faculty', 'HOD'].includes(user.role)
  return s.announcements.filter((a) => {
    if (a.status !== 'Published' && !(a.status === 'Scheduled' && a.publishAt <= now)) return false
    if (isAdmin) return true
    if (a.audience === 'students' && user.role !== 'Student') return false
    if (a.audience === 'faculty' && user.role === 'Student') return false
    if (a.batchIds?.length && user.role === 'Student' && !a.batchIds.includes(profile?.batchId)) return false
    if (a.departmentIds?.length && user.role !== 'Student' && !a.departmentIds.includes(profile?.departmentId)) return false
    return true
  }).sort((a, b) => (a.publishAt < b.publishAt ? 1 : -1))
}

export function notificationsFor(s, user, profile) {
  return s.notifications.filter((n) => matchesAudience(n.audience, user, profile)).sort((a, b) => (a.at < b.at ? 1 : -1))
}
