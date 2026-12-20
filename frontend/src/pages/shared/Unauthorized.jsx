import { ShieldAlert } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth.js'
import { homeFor } from '../../data/permissions.js'

export default function Unauthorized() {
  const { session } = useAuth()
  return (
    <div className="grid min-h-screen place-items-center p-5">
      <div className="card max-w-md p-8 text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-rose-50 text-rose-600"><ShieldAlert size={26} /></span>
        <h1 className="mt-4 text-2xl font-bold text-pine">You don't have access to this page</h1>
        <p className="mt-2 text-slate-500">Your role{session ? ` (${session.role})` : ''} isn't allowed to open it. If you think this is a mistake, contact the administrator.</p>
        <Link to={session ? homeFor(session.role) : '/login'} className="btn-primary mt-6">Go to my dashboard</Link>
      </div>
    </div>
  )
}
