import { addDays, rng, today, ymd, toMins, nowMins } from '../lib/utils.js'
import { occurrencesOn } from '../lib/schedule.js'

// Attendance is stored per session occurrence. Only exceptions are stored; everyone else is Present.
// Codes: A = Absent, O = On Duty, L = Approved Leave, T = Late
export function buildAttendance(timetable, students, leaves) {
  const r = rng(77)
  const byBatch = {}
  students.forEach((s) => (byBatch[s.batchId] ??= []).push(s.id))
  const t = today()
  const out = []
  for (let i = 30; i >= 0; i--) {
    const day = addDays(t, -i)
    const date = ymd(day)
    occurrencesOn(timetable, {}, day).forEach((o) => {
      if (i === 0 && toMins(o.end) > nowMins()) return
      const marks = {}
      const roster = byBatch[o.batchId] ?? []
      const special = i === 0 && o.templateId.startsWith('tt-23-') && o.start === '09:30'
      if (special) {
        roster.slice(20, 30).forEach((id) => (marks[id] = 'A'))
      } else {
        roster.forEach((id) => {
          const x = r()
          if (x < 0.045) marks[id] = 'A'
          else if (x < 0.055) marks[id] = 'T'
          else if (x < 0.06) marks[id] = 'O'
        })
      }
      leaves.filter((l) => l.applicantType === 'student' && l.status === 'Approved' && l.from <= date && l.to >= date).forEach((l) => { if (roster.includes(l.applicantId)) marks[l.applicantId] = 'L' })
      out.push({ id: o.key, sessionKey: o.key, templateId: o.templateId, date, batchId: o.batchId, subjectId: o.subjectId, facultyId: o.facultyId, marks, savedBy: o.facultyId, savedAt: `${date}T${o.end}:00`, history: [] })
    })
  }
  return out
}
