import { store } from './store.js'
import { uid } from '../lib/utils.js'

// audience: { userIds?, roles?, batchIds?, departmentIds?, all? }
export function notify({ title, text, link = '', audience }) {
  const n = { id: uid('N'), title, text, link, at: new Date().toISOString(), audience, readBy: [] }
  store.update((s) => ({ notifications: [n, ...s.notifications].slice(0, 500) }))
  return n
}

export const notificationService = {
  notify,
  markRead(id, userId) { store.update((s) => ({ notifications: s.notifications.map((n) => (n.id === id && !n.readBy.includes(userId) ? { ...n, readBy: [...n.readBy, userId] } : n)) })) },
  markAllRead(ids, userId) { store.update((s) => ({ notifications: s.notifications.map((n) => (ids.includes(n.id) && !n.readBy.includes(userId) ? { ...n, readBy: [...n.readBy, userId] } : n)) })) },
}
