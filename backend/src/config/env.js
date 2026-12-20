import 'dotenv/config'

export const env = {
  port: +(process.env.PORT ?? 5000),
  nodeEnv: process.env.NODE_ENV ?? 'development',
  clientOrigins: (process.env.CLIENT_ORIGIN ?? 'http://localhost:5173').split(',').map((s) => s.trim()).filter(Boolean),
  dbDriver: process.env.DB_DRIVER ?? 'mongo',
  mongoUri: process.env.MONGODB_URI ?? 'mongodb://127.0.0.1:27017/kims_methodder',
  jwtSecret: process.env.JWT_SECRET ?? 'dev-secret-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '7d',
  autoSeed: (process.env.AUTO_SEED ?? 'true') === 'true',
  allowDemoReset: (process.env.ALLOW_DEMO_RESET ?? 'true') === 'true',
}

if (env.nodeEnv === 'production' && env.jwtSecret.includes('change-me')) {
  console.error('JWT_SECRET must be set to a strong value in production.')
  process.exit(1)
}
