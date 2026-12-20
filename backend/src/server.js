import { env } from './config/env.js'
import { connectDb } from './db/index.js'
import { isEmpty, seedDatabase } from './seed/seed.js'
import { createApp } from './app.js'

await connectDb()
if (env.autoSeed && (await isEmpty())) {
  console.log('Empty database — loading demo data…')
  const r = await seedDatabase({ drop: false })
  console.log(`Seeded ${r.students} students, ${r.faculty} faculty, ${r.users} users`)
}
createApp().listen(env.port, () => console.log(`KIMS Methodder API on http://localhost:${env.port}/api`))
