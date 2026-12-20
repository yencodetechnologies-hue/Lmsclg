import { useCallback } from 'react'
import { useAuth } from './useAuth.js'
import { useStore } from './useStore.js'

// Front-end permission checks. The server must repeat these checks once a backend exists.
export function usePermissions() {
  const { session } = useAuth()
  const db = useStore()
  const perms = session ? db.permissions[session.role] ?? {} : {}
  const can = useCallback((module, action = 'view') => !!perms[module]?.includes(action), [perms])
  return { can, role: session?.role, permissions: perms }
}
