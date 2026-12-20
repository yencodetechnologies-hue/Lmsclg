import { useAuth } from './useAuth.js'
import { portalFor } from '../data/permissions.js'

// Portal-aware helpers so shared pages can link within the right portal
export function usePortal() {
  const { session, profile } = useAuth()
  const portal = portalFor(session?.role)
  const base = portal === 'faculty' ? '' : `/${portal}`
  return { portal, base, to: (p) => `${base}${p}`, session, profile, isAdmin: portal === 'admin', isFaculty: portal === 'faculty', isStudent: portal === 'student' }
}
