import { COLLECTIONS } from './collections.js'

// In-memory driver with the same interface as the MongoDB driver.
// Useful for demos and automated tests; data is lost when the process stops.
const data = Object.fromEntries(COLLECTIONS.map((c) => [c, new Map()]))
const kv = new Map()
const copy = (x) => (x === undefined ? x : structuredClone(x))
const match = (doc, filter) => Object.entries(filter).every(([k, v]) => (v && typeof v === 'object' && '$in' in v ? v.$in.includes(doc[k]) : Array.isArray(doc[k]) ? doc[k].includes(v) : doc[k] === v))

export const memoryDriver = {
  name: 'memory',
  async connect() { return this },
  async disconnect() {},
  async all(coll, filter = {}) { return [...data[coll].values()].filter((d) => match(d, filter)).map(copy) },
  async get(coll, id) { return copy(data[coll].get(id)) },
  async count(coll) { return data[coll].size },
  async upsertMany(coll, docs) { docs.forEach((d) => data[coll].set(d.id, copy(d))) },
  async deleteMany(coll, ids) { ids.forEach((id) => data[coll].delete(id)) },
  async kvGet(key) { return copy(kv.get(key)) },
  async kvSet(key, value) { kv.set(key, copy(value)) },
  async clear() { COLLECTIONS.forEach((c) => data[c].clear()); kv.clear() },
  async insertMany(coll, docs) { docs.forEach((d) => data[coll].set(d.id, copy(d))) },
}
