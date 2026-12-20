import { env } from '../config/env.js'
import { memoryDriver } from './memoryDriver.js'

// Repository used by every route. Swap drivers with DB_DRIVER=mongo|memory.
export let db = memoryDriver

export async function connectDb() {
  if (env.dbDriver === 'memory') { db = memoryDriver; console.log('Database: in-memory (data is not persisted)'); return db }
  const { mongoDriver } = await import('./mongoDriver.js')
  db = await mongoDriver.connect(env.mongoUri)
  console.log(`Database: MongoDB connected (${env.mongoUri.replace(/\/\/[^@]*@/, '//***@')})`)
  return db
}
