// DEMO authentication only. Credentials live in localStorage, which is NOT secure.
// In production replace login() with a POST /auth/login call that returns a JWT,
// and enforce every permission again on the server.
import { homeFor } from '../data/permissions.js'
import { apiRequest, USE_API } from '../config/api.js'
import { store, patch } from './store.js'
import { logActivity } from './activityService.js'

const SESSION_KEY = 'yencode.session'

function findUser(identifier) {
  const s = store.getState()
  const id = identifier.trim().toLowerCase()
  let user = s.users.find((u) => u.email.toLowerCase() === id)
  if (!user) {
    const f = s.faculty.find((x) => x.employeeId.toLowerCase() === id)
    const st = s.students.find((x) => x.studentId.toLowerCase() === id || x.roll.toLowerCase() === id)
    const refId = f?.id ?? st?.id
    if (refId) user = s.users.find((u) => u.refId === refId)
  }
  return user
}

function readSession() {
  try { return JSON.parse(localStorage.getItem(SESSION_KEY) ?? sessionStorage.getItem(SESSION_KEY) ?? 'null') } catch { return null }
}

export const authService = {
  getSession: readSession,
  async login(identifier, password, remember = true) {
    if (USE_API) {
      const r = await apiRequest('/api/auth/login', { method: 'POST', body: { identifier, password }, token: null })
      const session = { userId: r.user.id, role: r.user.role, refId: r.user.refId, refType: r.user.refType, name: r.user.name, token: r.token, at: Date.now() }
      ;(remember ? localStorage : sessionStorage).setItem(SESSION_KEY, JSON.stringify(session))
      ;(remember ? sessionStorage : localStorage).removeItem(SESSION_KEY)
      await store.loadFromServer()
      return { session, home: r.home }
    }
    await new Promise((r) => setTimeout(r, 350))
    const user = findUser(identifier)
    if (!user || user.password !== password) throw new Error('Incorrect email/ID or password.')
    if (user.status !== 'Active') throw new Error('This account is inactive. Please contact the administrator.')
    const session = { userId: user.id, role: user.role, refId: user.refId, refType: user.refType, name: user.name, at: Date.now() }
    ;(remember ? localStorage : sessionStorage).setItem(SESSION_KEY, JSON.stringify(session))
    ;(remember ? sessionStorage : localStorage).removeItem(SESSION_KEY)
    patch('users', user.id, { lastLogin: new Date().toISOString() })
    logActivity('Auth', 'Signed in', user.email, session)
    return { session, home: homeFor(user.role) }
  },
  logout() { localStorage.removeItem(SESSION_KEY); sessionStorage.removeItem(SESSION_KEY); store.clear() },
  async requestPasswordReset(identifier) {
    if (USE_API) return apiRequest('/api/auth/forgot-password', { method: 'POST', body: { identifier }, token: null })
    await new Promise((r) => setTimeout(r, 400))
    const user = findUser(identifier)
    // Always answer the same way so the form does not reveal which accounts exist
    return { message: 'If an account exists for this email or ID, password reset instructions have been sent to the registered email.', found: !!user }
  },
  async changePassword(userId, current, next) {
    if (USE_API) { await apiRequest('/api/auth/change-password', { method: 'POST', body: { current, next } }); return true }
    const u = store.getState().users.find((x) => x.id === userId)
    if (!u || u.password !== current) throw new Error('Current password is incorrect.')
    if (next.length < 8) throw new Error('New password must be at least 8 characters.')
    patch('users', userId, { password: next })
    return true
  },
}
