import { Router } from 'express'
import { db } from '../db/index.js'
import { env } from '../config/env.js'
import { ah } from '../middleware/error.js'
import { requireAuth } from '../middleware/auth.js'
import { buildBootstrap } from '../services/bootstrap.js'
import { seedDatabase } from '../seed/seed.js'
import authRoutes from './auth.routes.js'
import syncRoutes from './sync.routes.js'
import resourceRoutes from './resource.routes.js'
import domainRoutes from './domain.routes.js'

const r = Router()
r.get('/health', (req, res) => res.json({ ok: true, db: db.name, time: new Date().toISOString() }))

// Public info for the sign-in page
r.get('/public/info', ah(async (req, res) => {
  const settings = (await db.kvGet('settings')) ?? {}
  res.json({ settings, counts: { students: (await db.all('students', { status: 'Active' })).length, faculty: await db.count('faculty'), departments: (await db.all('departments', { status: 'Active' })).length } })
}))

r.use('/auth', authRoutes)
r.get('/bootstrap', requireAuth, ah(async (req, res) => res.json(await buildBootstrap(req.user))))
r.use('/sync', requireAuth, syncRoutes)
r.use('/data', requireAuth, resourceRoutes)
r.use('/', requireAuth, domainRoutes)

// Super Admin: restore demo data
r.post('/admin/reset-demo', requireAuth, ah(async (req, res) => {
  if (req.user.role !== 'Super Admin') return res.status(403).json({ message: 'Only Super Admin can reset data' })
  if (!env.allowDemoReset) return res.status(403).json({ message: 'Demo reset is disabled on this server' })
  res.json({ ok: true, ...(await seedDatabase({ drop: true })) })
}))
export default r
