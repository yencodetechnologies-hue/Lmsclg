import { addDays, rng, today, ymd } from '../lib/utils.js'

const reasons = ['Medical', 'Family function', 'Fever', 'Personal', 'Travel', 'Medical']
export function buildLeaves(students, faculty) {
  const t = today(), d = (n) => ymd(addDays(t, n))
  const b23 = students.filter((s) => s.batchId === 'b-23')
  const out = []
  // Today's requests for the demo faculty's class (1 pending, 5 approved)
  b23.slice(30, 36).forEach((s, i) => out.push({
    id: `LV-${1001 + i}`, applicantType: 'student', applicantId: s.id, batchId: s.batchId, type: i % 2 ? 'Casual' : 'Medical',
    from: d(0), to: d(i === 4 ? 2 : 0), reason: reasons[i], document: i % 2 ? null : 'medical-certificate.pdf',
    status: i === 0 ? 'Pending' : 'Approved', remarks: i === 0 ? [] : [{ by: 'F001', text: 'Approved. Get well soon.', at: `${d(-1)}T18:00:00` }],
    approverId: i === 0 ? null : 'F001', appliedAt: `${d(-1)}T09:${10 + i}:00`,
  }))
  const r = rng(5)
  const others = students.filter((s) => s.batchId !== 'b-23')
  for (let i = 0; i < 18; i++) {
    const s = others[Math.floor(r() * others.length)]
    const off = -Math.floor(r() * 25) + (i < 4 ? 6 : 0)
    const status = i < 4 ? 'Pending' : r() < 0.8 ? 'Approved' : 'Rejected'
    out.push({ id: `LV-${1100 + i}`, applicantType: 'student', applicantId: s.id, batchId: s.batchId, type: ['Medical', 'Casual', 'Personal'][i % 3], from: d(off), to: d(off + (i % 3)), reason: ['Viral fever', 'Sister\u2019s wedding', 'Dental procedure', 'Family emergency'][i % 4], document: null, status, remarks: status === 'Rejected' ? [{ by: 'F003', text: 'Clashes with internal assessment.', at: `${d(off - 1)}T12:00:00` }] : [], approverId: status === 'Pending' ? null : 'F003', appliedAt: `${d(off - 2)}T10:00:00` })
  }
  // Demo student history
  const demo = students[228]
  out.push({ id: 'LV-0901', applicantType: 'student', applicantId: demo.id, batchId: demo.batchId, type: 'Medical', from: d(-21), to: d(-20), reason: 'Fever and cold', document: 'prescription.pdf', status: 'Approved', remarks: [{ by: 'F001', text: 'Approved.', at: `${d(-22)}T17:00:00` }], approverId: 'F001', appliedAt: `${d(-22)}T08:00:00` })
  // Faculty leaves
  ;[[2, 'Conference — IAP national meet', 'Duty', 'Pending'], [4, 'Personal work', 'Casual', 'Pending'], [6, 'Medical', 'Medical', 'Approved'], [9, 'Family function', 'Casual', 'Approved']].forEach(([fi, reason, type, status], i) => {
    out.push({ id: `LV-F${201 + i}`, applicantType: 'faculty', applicantId: faculty[fi].id, batchId: null, type, from: d(3 + i * 2), to: d(4 + i * 2), reason, document: null, status, remarks: [], approverId: status === 'Approved' ? 'U-ADMIN' : null, appliedAt: `${d(-1)}T11:00:00` })
  })
  return out
}
