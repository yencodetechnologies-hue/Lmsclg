import { env } from './config/env.js'
import { connectDb } from './db/index.js'
import { isEmpty, seedDatabase } from './seed/seed.js'
import { createApp } from './app.js'

await connectDb()

// Bind the port before seeding so deploy health checks see a listener.
// Seed can take a while (and Atlas TLS can flake); never block listen on it.
createApp().listen(env.port, () => console.log(`KIMS Methodder API on http://localhost:${env.port}/api`))

if (env.autoSeed) {
  try {
    if (await isEmpty()) {
      console.log('Empty database — loading demo data…')
      const r = await seedDatabase({ drop: false })
      console.log(`Seeded ${r.students} students, ${r.faculty} faculty, ${r.users} users`)
    }
  } catch (err) {
    console.error('Auto-seed failed (API stays up):', err?.message ?? err)
  }
}
