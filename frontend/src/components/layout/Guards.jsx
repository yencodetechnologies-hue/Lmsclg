import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth.js'
import { usePermissions } from '../../hooks/usePermissions.js'
import { homeFor, portalFor } from '../../data/permissions.js'

// Requires a signed-in session
export function ProtectedRoute() {
  const { session } = useAuth()
  const loc = useLocation()
  if (!session) return <Navigate to="/login" replace state={{ from: loc.pathname }} />
  return <Outlet />
}

// Restricts a branch of routes to one portal (admin / faculty / student)
export function RoleGuard({ portal }) {
  const { session } = useAuth()
  if (portalFor(session.role) !== portal) return <Navigate to={homeFor(session.role)} replace />
  return <Outlet />
}

// Restricts a single page to a permission
export function Can({ module, action = 'view', children }) {
  const { can } = usePermissions()
  if (!can(module, action)) return <Navigate to="/unauthorized" replace />
  return children
}
