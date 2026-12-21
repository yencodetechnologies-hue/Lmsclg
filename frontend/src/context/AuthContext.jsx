import { createContext, useCallback, useEffect, useMemo, useState } from 'react'
import { authService } from '../services/authService.js'
import { store } from '../services/store.js'
import { USE_API } from '../config/api.js'
import { useStore } from '../hooks/useStore.js'

export const AuthContext = createContext(null)

function FullPageLoader({ text = 'Loading your workspace…' }) {
  return <div className="grid min-h-screen place-items-center bg-slate-50"><div className="text-center"><span className="mx-auto block h-10 w-10 animate-spin rounded-full border-4 border-brand-200 border-t-[#003a6f]" /><p className="mt-4 text-sm font-semibold text-slate-500">{text}</p></div></div>
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => authService.getSession())
  const [loadError, setLoadError] = useState('')
  const db = useStore()

  const login = useCallback(async (identifier, password, remember) => {
    const res = await authService.login(identifier, password, remember)
    setSession(res.session)
    return res
  }, [])
  const logout = useCallback(() => { authService.logout(); setSession(null) }, [])

  // Full-stack mode: load public info, restore the session's data, keep it fresh
  useEffect(() => {
    if (!USE_API) return
    store.loadPublic()
    const onUnauthorized = () => { authService.logout(); setSession(null) }
    window.addEventListener('yencode:unauthorized', onUnauthorized)
    return () => window.removeEventListener('yencode:unauthorized', onUnauthorized)
  }, [])
  useEffect(() => {
    if (!USE_API || !session || store.getState().hydrated) return
    store.loadFromServer().catch((e) => { if (e.status === 401) { authService.logout(); setSession(null) } else setLoadError(e.message) })
  }, [session])
  useEffect(() => {
    if (!USE_API || !session) return
    const t = setInterval(() => store.refresh(), 45000)
    const onFocus = () => store.refresh()
    window.addEventListener('focus', onFocus)
    return () => { clearInterval(t); window.removeEventListener('focus', onFocus) }
  }, [session])

  const value = useMemo(() => {
    const user = session ? db.users.find((u) => u.id === session.userId) : null
    // If the account was removed or deactivated, the session is no longer valid
    const valid = user && user.status === 'Active'
    const profile = !valid ? null : user.refType === 'faculty' ? db.faculty.find((f) => f.id === user.refId) : user.refType === 'student' ? db.students.find((s) => s.id === user.refId) : { id: user.id, name: user.name, departmentId: null }
    const s = valid ? { ...session, role: user.role, name: profile?.name ?? user.name } : null
    return { session: s, user: valid ? user : null, profile, login, logout, setSession }
  }, [session, db.users, db.faculty, db.students, login, logout])

  if (USE_API && session && !db.hydrated) {
    if (loadError) return <div className="grid min-h-screen place-items-center p-6 text-center"><div><p className="font-semibold text-rose-700">{loadError}</p><button className="btn-primary mt-4" onClick={() => { setLoadError(''); store.loadFromServer().catch((e) => setLoadError(e.message)) }}>Try again</button> <button className="btn-ghost mt-4" onClick={logout}>Sign out</button></div></div>
    return <FullPageLoader />
  }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
