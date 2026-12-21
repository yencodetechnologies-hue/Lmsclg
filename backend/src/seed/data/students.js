import { rng, pick } from '../lib/utils.js'
import { cities, firstNamesF, firstNamesM, lastInitials, streets } from './names.js'

const blood = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-']

export function buildStudents(batches, faculty) {
  const r = rng(2026)
  const out = []
  const perBatch = 114
  batches.forEach((b, bi) => {
    const mentors = faculty.filter((_, i) => i % 4 === bi)
    for (let i = 0; i < perBatch; i++) {
      const n = out.length
      const female = r() < 0.55
      const fn = n === 228 ? 'Kavya' : pick(r, female ? firstNamesF : firstNamesM)
      const li = n === 228 ? 'S' : pick(r, lastInitials)
      const name = `${fn} ${li}`.toUpperCase()
      const roll = `${b.year}-${String(i + 1).padStart(4, '0')}`
      const city = pick(r, cities)
      const mentor = mentors[i % mentors.length]
      out.push({
        id: `STU${String(n + 1).padStart(4, '0')}`,
        studentId: `YENC${String(b.year).slice(2)}${String(i + 1).padStart(3, '0')}`,
        roll, admissionNo: `ADM/${b.year}/${String(i + 1).padStart(3, '0')}`,
        name, gender: n === 228 ? 'Female' : female ? 'Female' : 'Male',
        email: n === 228 ? 'student@yencode.edu' : `${fn.toLowerCase().replace(/\s+/g, '')}.${roll.replace('-', '')}@students.yencode.edu`,
        mobile: `9${String(Math.floor(r() * 1e9)).padStart(9, '0')}`,
        dob: `${b.year - 18}-${String(1 + Math.floor(r() * 12)).padStart(2, '0')}-${String(1 + Math.floor(r() * 27)).padStart(2, '0')}`,
        bloodGroup: pick(r, blood),
        address: `${1 + Math.floor(r() * 120)}, ${pick(r, streets)}`, city, postalCode: `6${String(Math.floor(r() * 99999)).padStart(5, '0')}`, country: 'India',
        guardianName: `${pick(r, firstNamesM)} ${li}`, guardianPhone: `9${String(Math.floor(r() * 1e9)).padStart(9, '0')}`,
        emergencyContact: `9${String(Math.floor(r() * 1e9)).padStart(9, '0')}`,
        programme: 'MBBS', departmentId: mentor.departmentId, batchId: b.id, phase: b.phase,
        admissionDate: `${b.year}-08-${String(1 + (i % 25)).padStart(2, '0')}`,
        mentorId: mentor.id, photo: null, status: 'Active',
        documents: [{ id: `doc-${n}-1`, name: 'NEET Scorecard.pdf', uploadedAt: `${b.year}-08-01` }, { id: `doc-${n}-2`, name: 'Transfer Certificate.pdf', uploadedAt: `${b.year}-08-01` }],
      })
    }
  })
  return out
}
