import { useMemo } from 'react'
import { notificationsFor } from '../lib/selectors.js'
import { notificationService } from '../services/notificationService.js'
import { useAuth } from './useAuth.js'
import { useStore } from './useStore.js'

export function useNotifications() {
  const db = useStore()
  const { session, profile } = useAuth()
  const items = useMemo(() => (session ? notificationsFor(db, session, profile) : []), [db, session, profile])
  const unread = items.filter((n) => !n.readBy.includes(session?.userId))
  return {
    items, unread,
    markRead: (id) => notificationService.markRead(id, session.userId),
    markAllRead: () => notificationService.markAllRead(unread.map((n) => n.id), session.userId),
    isRead: (n) => n.readBy.includes(session?.userId),
  }
}
