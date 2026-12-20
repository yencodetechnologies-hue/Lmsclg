import { Link } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth.js'
import { homeFor } from '../../data/permissions.js'

export default function NotFound() {
  const { session } = useAuth()
  return (
    <div className="card mx-auto mt-10 max-w-lg p-10 text-center">
      <p className="text-6xl font-bold text-pine">404</p>
      <h1 className="mt-3 text-xl font-bold text-pine">Page not found</h1>
      <p className="mt-2 text-slate-500">The page you're looking for doesn't exist or was moved.</p>
      <Link to={session ? homeFor(session.role) : '/login'} className="btn-primary mt-6">Back to dashboard</Link>
    </div>
  )
}
