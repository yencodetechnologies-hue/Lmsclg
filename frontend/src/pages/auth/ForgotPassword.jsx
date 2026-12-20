import { ArrowLeft, MailCheck } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { authService } from '../../services/authService.js'

export default function ForgotPassword() {
  const [id, setId] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e) => { e.preventDefault(); setBusy(true); const r = await authService.requestPasswordReset(id); setMsg(r.message); setBusy(false) }
  return (
    <div className="grid min-h-screen place-items-center p-5">
      <div className="card w-full max-w-md p-7">
        <Link to="/login" className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline"><ArrowLeft size={16} /> Back to sign in</Link>
        <h1 className="mt-4 text-2xl font-bold text-pine">Reset your password</h1>
        <p className="mt-1 text-slate-500">Enter your registered email or ID. We'll send reset instructions to your registered email.</p>
        {msg ? (
          <div className="mt-6 flex gap-3 rounded-2xl bg-emerald-50 p-4 text-emerald-800"><MailCheck className="shrink-0" /><p className="text-sm">{msg} <br /><span className="text-emerald-700/80">(Demo: no email is actually sent. Ask an administrator to reset the password from Users.)</span></p></div>
        ) : (
          <form onSubmit={submit} className="mt-6 space-y-4">
            <label className="block"><span className="label">Email / Employee ID / Student ID</span><input className="input" value={id} onChange={(e) => setId(e.target.value)} required /></label>
            <button className="btn-primary w-full" disabled={!id || busy}>{busy ? 'Sending…' : 'Send reset instructions'}</button>
          </form>
        )}
      </div>
    </div>
  )
}
