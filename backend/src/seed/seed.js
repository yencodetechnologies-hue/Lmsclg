import { db } from '../db/index.js'
import { COLLECTIONS, KV_KEYS } from '../db/collections.js'
import { hashPassword } from '../services/passwords.js'
import { buildSeed } from './data/index.js'

// Loads the demo dataset (456 students, 30 faculty, 19 departments …) into the database.
export async function seedDatabase({ drop = true } = {}) {
  const s = buildSeed()
  if (drop) await db.clear()
  // Demo users share a few passwords; hash each distinct password once to keep seeding fast
  const cache = new Map()
  for (const u of s.users) {
    if (!cache.has(u.password)) cache.set(u.password, await hashPassword(u.password))
    u.passwordHash = cache.get(u.password)
    delete u.password
  }
  for (const c of COLLECTIONS) await db.insertMany(c, (s[c] ?? []).map((d) => ({ ...d, id: String(d.id) })))
  for (const k of KV_KEYS) await db.kvSet(k, s[k] ?? {})
  await db.kvSet('meta', { seededAt: s.seededAt, version: s.version })
  return { students: s.students.length, faculty: s.faculty.length, users: s.users.length }
}

export async function isEmpty() { return (await db.count('users')) === 0 }
