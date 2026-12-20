import { store, insert, ok } from './store.js'
import { uid } from '../lib/utils.js'

export const messageService = {
  getConversations: (userId) => ok(store.getState().conversations.filter((c) => c.participants.includes(userId))),
  startConversation(fromUserId, toUserId) {
    const existing = store.getState().conversations.find((c) => c.participants.length === 2 && c.participants.includes(fromUserId) && c.participants.includes(toUserId))
    if (existing) return existing
    const c = { id: uid('CV'), participants: [fromUserId, toUserId], messages: [], lastRead: {} }
    insert('conversations', c)
    return c
  },
  async send(convId, from, text) {
    const msg = { id: uid('m'), from, text: text.trim(), at: new Date().toISOString() }
    store.update((s) => ({ conversations: s.conversations.map((c) => (c.id === convId ? { ...c, messages: [...c.messages, msg], lastRead: { ...c.lastRead, [from]: msg.at } } : c)) }))
    return msg
  },
  markRead(convId, userId) {
    const c = store.getState().conversations.find((x) => x.id === convId)
    const last = c?.messages.at(-1)?.at
    if (!c || !last || c.lastRead?.[userId] === last) return
    store.update((s) => ({ conversations: s.conversations.map((x) => (x.id === convId ? { ...x, lastRead: { ...x.lastRead, [userId]: last } } : x)) }))
  },
}
