import { Router } from 'express'
import { db } from '../db/index.js'
import { COLLECTIONS } from '../db/collections.js'
import { ah } from '../middleware/error.js'
import { MODULE_OF, can, portalOf } from '../services/access.js'
import { strip } from '../services/passwords.js'
import { applyChanges } from './sync.routes.js'

// Generic REST for every collection, for integrations and mobile apps:
//   GET    /api/data/:collection?field=value
//   GET    /api/data/:collection/:id
//   POST   /api/data/:collection          (create)
//   PUT    /api/data/:collection/:id      (replace)
//   PATCH  /api/data/:collection/:id      (merge)
//   DELETE /api/data/:collection/:id
// Reads are limited to admin/faculty roles with view permission; students use /api/bootstrap.
const r = Router()
const guardRead = (req, res, next) => {
  const c = req.params.collection
  if (!COLLECTIONS.includes(c)) return res.status(404).json({ message: 'Unknown collection' })
  if (portalOf(req.user.role) === 'student') return res.status(403).json({ message: 'Use /api/bootstrap' })
  const module = MODULE_OF[c]
  if (module && req.user.role !== 'Super Admin' && !can(req.perms, module, 'view')) return res.status(403).json({ message: `Not allowed: ${module}.view` })
  next()
}
const out = (c, d) => (c === 'users' ? strip(d) : d)

r.get('/:collection', guardRead, ah(async (req, res) => {
  const filter = Object.fromEntries(Object.entries(req.query).filter(([k]) => !['limit', 'skip'].includes(k)))
  const all = await db.all(req.params.collection, filter)
  const skip = +(req.query.skip ?? 0), limit = Math.min(+(req.query.limit ?? 1000), 5000)
  res.json({ total: all.length, items: all.slice(skip, skip + limit).map((d) => out(req.params.collection, d)) })
}))
r.get('/:collection/:id', guardRead, ah(async (req, res) => {
  const d = await db.get(req.params.collection, req.params.id)
  return d ? res.json(out(req.params.collection, d)) : res.status(404).json({ message: 'Not found' })
}))
r.post('/:collection', ah(async (req, res) => {
  const doc = { id: req.body.id ?? `${req.params.collection.slice(0, 3).toUpperCase()}-${Date.now().toString(36)}`, ...req.body }
  if (await db.get(req.params.collection, doc.id)) return res.status(409).json({ message: 'id already exists' })
  await applyChanges(req.user, req.perms, req.params.collection, [doc])
  res.status(201).json(out(req.params.collection, await db.get(req.params.collection, doc.id)))
}))
r.put('/:collection/:id', ah(async (req, res) => {
  await applyChanges(req.user, req.perms, req.params.collection, [{ ...req.body, id: req.params.id }])
  res.json(out(req.params.collection, await db.get(req.params.collection, req.params.id)))
}))
r.patch('/:collection/:id', ah(async (req, res) => {
  const prev = await db.get(req.params.collection, req.params.id)
  if (!prev) return res.status(404).json({ message: 'Not found' })
  const { passwordHash, ...rest } = prev; void passwordHash
  await applyChanges(req.user, req.perms, req.params.collection, [{ ...rest, ...req.body, id: req.params.id }])
  res.json(out(req.params.collection, await db.get(req.params.collection, req.params.id)))
}))
r.delete('/:collection/:id', ah(async (req, res) => {
  const r2 = await applyChanges(req.user, req.perms, req.params.collection, [], [req.params.id])
  res.json({ ok: true, ...r2 })
}))
export default r
