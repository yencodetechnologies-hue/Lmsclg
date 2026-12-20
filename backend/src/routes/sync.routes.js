import { Router } from 'express'
import { db } from '../db/index.js'
import { COLLECTIONS, KV_KEYS } from '../db/collections.js'
import { ah } from '../middleware/error.js'
import { authorizeDoc, authorizeKv } from '../services/access.js'
import { hashPassword } from '../services/passwords.js'

// POST /api/sync — the web app sends the documents it changed.
//   { collection: 'leaves', upserts: [doc, …], deletes: ['id', …] }
//   { key: 'progress', value: {…} }
// Every document is authorized against the caller's role before anything is written.
const r = Router()

export async function applyChanges(user, perms, collection, upserts = [], deletes = []) {
  if (!COLLECTIONS.includes(collection)) { const e = new Error(`Unknown collection ${collection}`); e.status = 400; throw e }
  const toWrite = []
  for (const raw of upserts) {
    if (!raw?.id) { const e = new Error('Every document needs an id'); e.status = 400; throw e }
    const next = { ...raw, id: String(raw.id) }
    const prev = await db.get(collection, next.id)
    if (collection === 'users') {
      // Never accept a hash from the client; keep the stored one unless a new password is set
      delete next.passwordHash
      const pw = next.password; delete next.password
      await authorizeDoc(user, perms, collection, prev && { ...prev, passwordHash: undefined }, next)
      next.passwordHash = pw ? await hashPassword(pw) : prev?.passwordHash
    } else {
      await authorizeDoc(user, perms, collection, prev, next)
    }
    toWrite.push(next)
  }
  const toDelete = []
  for (const id of deletes) {
    const prev = await db.get(collection, String(id))
    if (!prev) continue
    await authorizeDoc(user, perms, collection, prev, null)
    toDelete.push(String(id))
  }
  await db.upsertMany(collection, toWrite)
  await db.deleteMany(collection, toDelete)
  return { upserted: toWrite.length, deleted: toDelete.length }
}

r.post('/', ah(async (req, res) => {
  const { collection, upserts, deletes, key, value } = req.body ?? {}
  if (key) {
    if (!KV_KEYS.includes(key)) return res.status(400).json({ message: `Unknown setting ${key}` })
    const prev = (await db.kvGet(key)) ?? {}
    await authorizeKv(req.user, req.perms, key, prev, value)
    // Students only ever send their own slice of progress; merge it into the full object
    await db.kvSet(key, key === 'progress' && req.user.role === 'Student' ? { ...prev, [req.user.refId]: value?.[req.user.refId] ?? {} } : value)
    return res.json({ ok: true })
  }
  res.json({ ok: true, ...(await applyChanges(req.user, req.perms, collection, upserts, deletes)) })
}))

export default r
