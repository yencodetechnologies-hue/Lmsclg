import mongoose from 'mongoose'
import { COLLECTIONS } from './collections.js'

// Flexible schemas: each document has a unique string `id` (shared with the frontend);
// the remaining fields follow the shapes in src/seed/data. Indexes cover the common queries.
const INDEXES = {
  users: [{ email: 1 }, { refId: 1 }],
  students: [{ batchId: 1 }, { studentId: 1 }, { roll: 1 }],
  faculty: [{ departmentId: 1 }, { employeeId: 1 }],
  attendance: [{ batchId: 1, date: 1 }, { facultyId: 1, date: 1 }],
  leaves: [{ applicantId: 1 }, { status: 1 }],
  results: [{ examId: 1 }, { studentId: 1 }],
  submissions: [{ assignmentId: 1 }, { studentId: 1 }],
  payments: [{ studentId: 1 }],
  materials: [{ courseId: 1 }],
  conversations: [{ participants: 1 }],
}

const models = {}
for (const name of COLLECTIONS) {
  const schema = new mongoose.Schema({ id: { type: String, required: true, unique: true, index: true } }, { strict: false, minimize: false, versionKey: false, collection: name })
  ;(INDEXES[name] ?? []).forEach((ix) => schema.index(ix))
  schema.set('toJSON', { transform: (_, ret) => { delete ret._id; return ret } })
  models[name] = mongoose.models[name] ?? mongoose.model(name, schema)
}
const kvSchema = new mongoose.Schema({ key: { type: String, unique: true, required: true }, value: mongoose.Schema.Types.Mixed }, { minimize: false, versionKey: false, collection: 'kv' })
const KV = mongoose.models.kv ?? mongoose.model('kv', kvSchema)

const clean = (d) => { if (!d) return d; const { _id, ...rest } = d; void _id; return rest }

export const mongoDriver = {
  name: 'mongo',
  async connect(uri) {
    mongoose.set('strictQuery', true)
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 30000,
      // Prefer IPv4 — some VPS hosts fail Atlas TLS over broken IPv6 paths (alert 80).
      family: 4,
    })
    return this
  },
  async disconnect() { await mongoose.disconnect() },
  async all(coll, filter = {}) { return (await models[coll].find(filter).lean()).map(clean) },
  async get(coll, id) { return clean(await models[coll].findOne({ id }).lean()) },
  async count(coll) { return models[coll].estimatedDocumentCount() },
  async upsertMany(coll, docs) {
    if (!docs.length) return
    await models[coll].bulkWrite(docs.map((d) => ({ replaceOne: { filter: { id: d.id }, replacement: d, upsert: true } })), { ordered: false })
  },
  async deleteMany(coll, ids) { if (ids.length) await models[coll].deleteMany({ id: { $in: ids } }) },
  async kvGet(key) { return (await KV.findOne({ key }).lean())?.value },
  async kvSet(key, value) { await KV.updateOne({ key }, { $set: { value } }, { upsert: true }) },
  async clear() { await Promise.all([...COLLECTIONS.map((c) => models[c].deleteMany({})), KV.deleteMany({})]) },
  async insertMany(coll, docs) { for (let i = 0; i < docs.length; i += 1000) await models[coll].insertMany(docs.slice(i, i + 1000), { ordered: false }) },
}
