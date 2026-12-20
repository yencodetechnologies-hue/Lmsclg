import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import morgan from 'morgan'
import { env } from './config/env.js'
import { errorHandler, notFound } from './middleware/error.js'
import routes from './routes/index.js'

export function createApp() {
  const app = express()
  app.disable('x-powered-by')
  app.use(helmet())
  app.use(cors({ origin: (origin, cb) => cb(null, !origin || env.clientOrigins.includes(origin) || env.clientOrigins.includes('*')), credentials: false }))
  app.use(express.json({ limit: '15mb' }))
  if (env.nodeEnv !== 'test') app.use(morgan(env.nodeEnv === 'production' ? 'combined' : 'dev'))
  app.use('/api', routes)
  app.use(notFound)
  app.use(errorHandler)
  return app
}
