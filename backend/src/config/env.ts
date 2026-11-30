import dotenv from 'dotenv'

dotenv.config()

const port = Number(process.env.PORT ?? 5000)
const databaseUrl = process.env.DATABASE_URL

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be a valid port number')
}

if (!databaseUrl) {
  throw new Error('DATABASE_URL is required')
}

export const env = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port,
  databaseUrl,
}