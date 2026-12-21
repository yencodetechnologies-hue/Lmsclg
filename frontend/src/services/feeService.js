import { store, insert, patch, ok } from './store.js'
import { logActivity } from './activityService.js'
import { notify } from './notificationService.js'
import { inr, uid } from '../lib/utils.js'

export const feeService = {
  getStructures: () => ok(store.getState().feeStructures),
  async createStructure(d) { const item = { id: uid('FS'), components: [], ...d }; insert('feeStructures', item); logActivity('Fees', 'Structure created', d.name); return item },
  async updateStructure(id, d) { patch('feeStructures', id, d); logActivity('Fees', 'Structure updated', d.name ?? id); return true },
  // Simulated payment only — no gateway
  async recordPayment({ studentId, structureId, amount, method, date, note }) {
    const s = store.getState()
    const n = Math.max(5000, ...s.payments.map((p) => +p.receiptNo.split('/').pop())) + 1
    const item = { id: uid('PAY'), receiptNo: `YENC/R/${n}`, studentId, structureId, amount: +amount, method, date, note: note ?? '' }
    insert('payments', item)
    logActivity('Fees', 'Payment recorded', `${item.receiptNo} · ${inr(amount)}`)
    notify({ title: 'Fee payment received', text: `${inr(amount)} received. Receipt ${item.receiptNo}.`, link: '/student/profile', audience: { userIds: [`U-${studentId}`] } })
    return item
  },
}
