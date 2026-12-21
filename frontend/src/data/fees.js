import { addDays, rng, today, ymd } from '../lib/utils.js'

export function buildFees(batches, students) {
  const t = today()
  const structures = batches.map((b) => ({
    id: `FS-${b.id.slice(2)}`, name: `Annual fees 2026-27 — ${b.code}`, batchId: b.id, dueDate: ymd(addDays(t, -20)),
    components: [{ label: 'Tuition fee', amount: 350000 }, { label: 'Hostel & mess', amount: 85000 }, { label: 'Examination fee', amount: 15000 }, { label: 'Library & lab', amount: 10000 }],
  }))
  const r = rng(13), payments = []
  let rc = 5001
  students.forEach((s) => {
    const total = 460000, x = r()
    const method = ['UPI', 'Bank transfer', 'Card', 'Demand draft'][Math.floor(r() * 4)]
    if (x < 0.7) payments.push({ id: `PAY-${rc}`, receiptNo: `YENC/R/${rc++}`, studentId: s.id, structureId: `FS-${s.batchId.slice(2)}`, amount: total, method, date: ymd(addDays(t, -Math.floor(r() * 80) - 10)), note: 'Full payment' })
    else if (x < 0.9) payments.push({ id: `PAY-${rc}`, receiptNo: `YENC/R/${rc++}`, studentId: s.id, structureId: `FS-${s.batchId.slice(2)}`, amount: 230000, method, date: ymd(addDays(t, -Math.floor(r() * 80) - 10)), note: 'First instalment' })
  })
  return { feeStructures: structures, payments }
}
