import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'
import { db } from '../db/index.js'
import { permissionsFor } from '../services/access.js'

export const signToken = (user) => jwt.sign({ sub: user.id, role: user.role }, env.jwtSecret, { expiresIn: env.jwtExpiresIn })

// Verifies the Bearer token and loads the current user + role permissions on req
export async function requireAuth(req, res, next) {
  try {
    const token = (req.headers.authorization ?? '').replace(/^Bearer\s+/i, '')
    if (!token) return res.status(401).json({ message: 'Sign in required' })
    const payload = jwt.verify(token, env.jwtSecret)
    const user = await db.get('users', payload.sub)
    if (!user || user.status !== 'Active') return res.status(401).json({ message: 'Account not active' })
    req.user = user
    req.perms = await permissionsFor(user.role)
    next()
  } catch {
    res.status(401).json({ message: 'Session expired. Please sign in again.' })
  }
}

export const requirePermission = (module, action = 'view') => (req, res, next) =>
  req.user.role === 'Super Admin' || req.perms?.[module]?.includes(action) ? next() : res.status(403).json({ message: `Not allowed: ${module}.${action}` })
