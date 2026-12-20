// npm run seed        → loads demo data (replaces existing data)
import { connectDb, db } from '../db/index.js'
import { seedDatabase } from '../seed/seed.js'

await connectDb()
const r = await seedDatabase({ drop: true })
console.log(`Seeded: ${r.students} students, ${r.faculty} faculty, ${r.users} user accounts`)
await db.disconnect()
process.exit(0)
