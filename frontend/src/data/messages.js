import { addDays, today, ymd } from '../lib/utils.js'

export function buildMessages() {
  const t = today(), at = (n, h) => `${ymd(addDays(t, n))}T${h}:00`
  const c = (id, participants, msgs) => ({ id, participants, messages: msgs.map(([from, text, when], i) => ({ id: `${id}-m${i}`, from, text, at: when })), lastRead: {} })
  return [
    c('CV-1', ['U-F001', 'U-STU0229'], [['U-STU0229', 'Good morning sir, can I submit the growth chart assignment as a scanned PDF?', at(-1, '19:05')], ['U-F001', 'Yes, a clear scanned PDF is fine.', at(-1, '20:10')], ['U-STU0229', 'Thank you sir!', at(-1, '20:12')]]),
    c('CV-2', ['U-F001', 'U-F002'], [['U-F002', 'Can you review bed 7 in the NICU before rounds?', at(0, '08:24')], ['U-F002', 'The baby had a desaturation episode overnight.', at(0, '08:25')]]),
    c('CV-3', ['U-F001', 'U-ADMIN'], [['U-ADMIN', 'Your duty roster for January has been published.', at(-2, '11:00')]]),
    c('CV-4', ['U-STU0229', 'U-ADMIN'], [['U-ADMIN', 'Please collect your hall ticket from the exam cell.', at(-3, '10:30')]]),
  ]
}
