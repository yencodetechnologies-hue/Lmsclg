import { env } from './config/env.js'
import { connectDb } from './db/index.js'
import { isEmpty, seedDatabase } from './seed/seed.js'
import { createApp } from './app.js'

await connectDb()

// Bind the port before seeding so deploy health checks see a listener.
// Seed can take a while (and Atlas TLS can flake); never block listen on it.
createApp().listen(env.port, () => console.log(`Yencode LMS API on http://localhost:${env.port}/api`))

if (env.autoSeed) {
  try {
    if (await isEmpty()) {
      console.log('Empty database — loading demo data…')
      const r = await seedDatabase({ drop: false })
      console.log(`Seeded ${r.students} students, ${r.faculty} faculty, ${r.users} users`)
    } else {
      const { getDb } = await import('./db/index.js')
      const db = getDb()
      const settings = (await db.kvGet('settings')) ?? {}
      if (!settings.institution || /kims/i.test(settings.institution)) {
        await db.kvSet('settings', { ...settings, institution: 'Yencode Medical College' })
        console.log('Updated institution name to Yencode Medical College')
      }
    }
  } catch (err) {
    console.error('Auto-seed failed (API stays up):', err?.message ?? err)
  }
}
