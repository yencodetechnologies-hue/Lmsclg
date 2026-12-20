import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import { db } from '../db/index.js'
import { ah } from '../middleware/error.js'
import { requireAuth, signToken } from '../middleware/auth.js'
import { hashPassword, strip, verifyPassword } from '../services/passwords.js'
import { portalOf } from '../services/access.js'

const r = Router()
const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false, message: { message: 'Too many sign-in attempts. Try again in a few minutes.' } })
const HOME = { admin: '/admin/dashboard', faculty: '/dashboard', student: '/student/dashboard' }

async function findUser(identifier) {
  const id = String(identifier ?? '').trim().toLowerCase()
  if (!id) return null
  const users = await db.all('users')
  let u = users.find((x) => x.email?.toLowerCase() === id)
  if (!u) {
    const f = (await db.all('faculty')).find((x) => x.employeeId?.toLowerCase() === id)
    const s = f ? null : (await db.all('students')).find((x) => x.studentId?.toLowerCase() === id || x.roll?.toLowerCase() === id)
    const ref = f?.id ?? s?.id
    if (ref) u = users.find((x) => x.refId === ref)
  }
  return u
}

// POST /api/auth/login  { identifier, password }
r.post('/login', loginLimiter, ah(async (req, res) => {
  const { identifier, password } = req.body ?? {}
  const user = await findUser(identifier)
  if (!user || !(await verifyPassword(password ?? '', user.passwordHash))) return res.status(401).json({ message: 'Incorrect email/ID or password.' })
  if (user.status !== 'Active') return res.status(403).json({ message: 'This account is inactive. Please contact the administrator.' })
  await db.upsertMany('users', [{ ...user, lastLogin: new Date().toISOString() }])
  await db.upsertMany('activity', [{ id: `ACT-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, at: new Date().toISOString(), userId: user.id, userName: user.name, role: user.role, module: 'Auth', action: 'Signed in', detail: user.email }])
  res.json({ token: signToken(user), user: strip(user), home: HOME[portalOf(user.role)] })
}))

r.get('/me', requireAuth, (req, res) => res.json({ user: strip(req.user), permissions: req.perms }))

r.post('/change-password', requireAuth, ah(async (req, res) => {
  const { current, next } = req.body ?? {}
  if (!(await verifyPassword(current ?? '', req.user.passwordHash))) return res.status(400).json({ message: 'Current password is incorrect.' })
  if (!next || next.length < 8) return res.status(400).json({ message: 'New password must be at least 8 characters.' })
  await db.upsertMany('users', [{ ...req.user, passwordHash: await hashPassword(next) }])
  res.json({ ok: true })
}))

// Always answers the same way so it does not reveal which accounts exist.
// TODO production: send a signed, expiring reset link by email.
r.post('/forgot-password', loginLimiter, ah(async (req, res) => {
  await findUser(req.body?.identifier)
  res.json({ message: 'If an account exists for this email or ID, password reset instructions have been sent to the registered email.' })
}))

export default r
