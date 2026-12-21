import { Building2, Eye, EyeOff, GraduationCap, LogIn, ShieldCheck, Stethoscope, UserRoundCog } from 'lucide-react'
import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth.js'
import { homeFor, portalFor } from '../../data/permissions.js'
import { DEMO_PASSWORDS } from '../../data/index.js'
import { useStore } from '../../hooks/useStore.js'
import { USE_API } from '../../config/api.js'

const demo = [
  { role: 'Super Admin', email: 'admin@yencode.edu', password: DEMO_PASSWORDS.admin, icon: ShieldCheck, tint: 'bg-p-blue' },
  { role: 'Principal', email: 'principal@yencode.edu', password: DEMO_PASSWORDS.principal, icon: Building2, tint: 'bg-p-trend' },
  { role: 'HOD', email: 'hod@yencode.edu', password: DEMO_PASSWORDS.hod, icon: UserRoundCog, tint: 'bg-p-peach' },
  { role: 'Faculty', email: 'faculty@yencode.edu', password: DEMO_PASSWORDS.faculty, icon: Stethoscope, tint: 'bg-p-green' },
  { role: 'Student', email: 'student@yencode.edu', password: DEMO_PASSWORDS.student, icon: GraduationCap, tint: 'bg-p-yellow' },
]

export default function Login() {
  const { session, login } = useAuth()
  const db = useStore()
  const nav = useNavigate()
  const loc = useLocation()
  const [id, setId] = useState('')
  const [pw, setPw] = useState('')
  const [show, setShow] = useState(false)
  const [remember, setRemember] = useState(true)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  if (session) return <Navigate to={homeFor(session.role)} replace />

  const submit = async (e, creds) => {
    e?.preventDefault()
    setErr(''); setBusy(true)
    try {
      const r = await login(creds?.email ?? id, creds?.password ?? pw, remember)
      const from = loc.state?.from
      const fromPortal = from?.startsWith('/admin') ? 'admin' : from?.startsWith('/student') ? 'student' : 'faculty'
      nav(from && fromPortal === portalFor(r.session.role) ? from : r.home, { replace: true })
    } catch (ex) { setErr(ex.message) } finally { setBusy(false) }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <section className="relative hidden overflow-hidden bg-pine p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-cyan-300/35 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 left-10 h-96 w-96 rounded-full bg-sky-400/25 blur-3xl" />
        <div className="relative flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-white text-pine"><svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z" /></svg></span>
          <span><span className="block text-xl font-bold">Yencode LMS</span><span className="text-sm text-sky-100/80">{db.settings.institution}</span></span>
        </div>
        <div className="relative max-w-lg">
          <h1 className="text-[44px] font-bold leading-[1.08] tracking-tight">One place for classes, clinical postings and progress.</h1>
          <p className="mt-4 text-lg text-sky-50/80">Administrators, faculty and MBBS students work from the same timetable, attendance and results — each with their own portal.</p>
          <div className="mt-8 grid grid-cols-3 gap-3">
            {[[db.publicCounts?.students ?? db.students.length, 'Students'], [db.publicCounts?.faculty ?? db.faculty.length, 'Faculty'], [db.publicCounts?.departments ?? db.departments.filter((d) => d.status === 'Active').length, 'Departments']].filter(([n]) => n > 0).map(([n, l]) => (
              <div key={l} className="rounded-2xl bg-white/10 p-4 ring-1 ring-white/15"><p className="text-3xl font-bold">{n}</p><p className="text-sm text-sky-50/80">{l}</p></div>
            ))}
          </div>
        </div>
        <p className="relative text-sm text-sky-50/60">{USE_API ? 'Connected to the Yencode server.' : 'Demo build — data is stored only in this browser.'}</p>
      </section>

      <section className="flex items-center justify-center p-5 sm:p-10">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-pine text-white"><svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z" /></svg></span>
            <span className="text-lg font-bold text-pine">Yencode LMS</span>
          </div>
          <h2 className="text-[30px] font-bold tracking-tight text-pine">Sign in</h2>
          <p className="mt-1 text-slate-500">Use your email, employee ID or student ID.</p>
          <form onSubmit={submit} className="mt-7 space-y-4" noValidate>
            <label className="block"><span className="label">Email / Employee ID / Student ID</span>
              <input className="input" autoComplete="username" value={id} onChange={(e) => setId(e.target.value)} placeholder="e.g. faculty@yencode.edu or YENC23001" required /></label>
            <label className="block"><span className="label">Password</span>
              <span className="relative block">
                <input className="input pr-11" type={show ? 'text' : 'password'} autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} required />
                <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'} className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-slate-500 hover:bg-slate-100">{show ? <EyeOff size={17} /> : <Eye size={17} />}</button>
              </span></label>
            <div className="flex items-center justify-between text-sm">
              <label className="flex items-center gap-2 text-slate-600"><input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} /> Remember me</label>
              <Link to="/forgot-password" className="font-semibold text-brand-700 hover:underline">Forgot password?</Link>
            </div>
            {err && <p role="alert" className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700">{err}</p>}
            <button className="btn-primary w-full py-3 text-[15px]" disabled={busy || !id || !pw}><LogIn size={17} />{busy ? 'Signing in…' : 'Sign in'}</button>
          </form>

          {db.settings.demoMode && (
            <div className="mt-8">
              <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">Demo accounts — tap to sign in</p>
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {demo.map((d) => { const I = d.icon; return (
                  <button key={d.role} onClick={(e) => submit(e, d)} disabled={busy} className={`rounded-2xl ${d.tint} p-3.5 text-left transition hover:-translate-y-0.5 hover:shadow-md`}>
                    <I size={20} className="text-pine" /><p className="mt-2 font-bold text-pine">{d.role}</p><p className="truncate text-xs text-slate-600">{d.email}</p><p className="text-xs text-slate-500">{d.password}</p>
                  </button>
                ) })}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
