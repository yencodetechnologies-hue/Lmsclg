import { addDays, today, ymd } from '../lib/utils.js'

const SLOTS = [
  { key: 'S1', start: '08:00', end: '09:00', type: 'Theory' },
  { key: 'S2', start: '09:30', end: '12:30', type: 'Clinical' },
  { key: 'S3', start: '13:30', end: '14:30', type: 'Theory' },
  { key: 'S4', start: '14:45', end: '16:15', type: 'Practical' },
]
const phaseSubjects = {
  'b-25': ['ana', 'phy', 'bio'],
  'b-24': ['pat', 'pha', 'mic', 'for'],
  'b-23': ['com', 'oph', 'ent', 'ped'],
  'b-22': ['med', 'sur', 'obg', 'ort', 'der', 'psy', 'ans', 'rad'],
}
const hall = { 'b-25': 'Lecture Hall 1', 'b-24': 'Lecture Hall 2', 'b-23': 'Lecture Hall 3', 'b-22': 'Lecture Hall 4' }

export function buildTimetable(batches, subjects, faculty, departments) {
  const t = today()
  const startDate = ymd(addDays(t, -120)), endDate = ymd(addDays(t, 150))
  const dep = Object.fromEntries(departments.map((d) => [d.id, d]))
  const facBy = (depId) => faculty.filter((f) => f.departmentId === depId)
  const out = []
  batches.forEach((b) => {
    const L = phaseSubjects[b.id]
    for (let d = 1; d <= 6; d++) {
      SLOTS.forEach((s, si) => {
        if (s.key === 'S4' && d % 2 === 0) return
        let code = L[(d + si) % L.length]
        if (b.id === 'b-23' && s.key === 'S2') code = { 1: 'ped', 2: 'com', 3: 'ped', 4: 'oph', 5: 'ent', 6: 'ped' }[d]
        if (b.id === 'b-23' && s.key !== 'S2' && code === 'ped') code = 'com'
        const subject = subjects.find((x) => x.id === `sub-${code}`)
        const fs = facBy(subject.departmentId)
        let fac = fs[(d + si) % fs.length]
        if (b.id === 'b-23' && s.key === 'S2' && code === 'ped') fac = faculty[0]
        const type = s.key === 'S2' ? (b.phase.startsWith('Phase 3') ? 'Clinical' : 'Practical') : s.type
        const dname = dep[subject.departmentId].name
        out.push({
          id: `tt-${b.id.slice(2)}-${d}-${s.key}`,
          title: type === 'Clinical' ? 'Clinical Posting' : type === 'Practical' ? `${dname} Practical` : `${dname} Lecture`,
          type, subjectId: subject.id, facultyId: fac.id, batchId: b.id,
          days: [d], date: null, start: s.start, end: s.end,
          venueType: type === 'Clinical' ? 'Clinical posting' : type === 'Practical' ? 'Laboratory' : 'Lecture Hall',
          venue: type === 'Clinical' ? `${dname} Ward, Block B` : type === 'Practical' ? `${dname} Lab` : hall[b.id],
          startDate, endDate, status: 'Active',
        })
      })
    }
  })
  return out
}
