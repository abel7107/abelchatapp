
import dotenv from 'dotenv'

dotenv.config()

// 1. Read environment variables.
const port = Number(process.env.PORT ?? 5000)
const databaseUrl = process.env.DATABASE_URL
const resendApiKey = process.env.RESEND_API_KEY
const emailFrom = process.env.EMAIL_FROM
const appUrl = process.env.APP_URL
const jwtAccessSecret = process.env.JWT_ACCESS_SECRET
const totpEncryptionKey = process.env.TOTP_ENCRYPTION_KEY

// 2. Validate configuration.
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be a valid port number')
}

if (!databaseUrl) {
  throw new Error('DATABASE_URL is required')
}

if (!resendApiKey) {
  throw new Error('RESEND_API_KEY is required')
}

if (!emailFrom) {
  throw new Error('EMAIL_FROM is required')
}

if (!appUrl) {
  throw new Error('APP_URL is required')
}

if (!jwtAccessSecret || jwtAccessSecret.length < 32) {
  throw new Error('JWT_ACCESS_SECRET must contain at least 32 characters')
}

// Decode and validate the AES-256 encryption key.
if (!totpEncryptionKey) {
  throw new Error('TOTP_ENCRYPTION_KEY is required')
}

const decodedTotpEncryptionKey = Buffer.from(
  totpEncryptionKey,
  'base64',
)

if (
  decodedTotpEncryptionKey.length !== 32 ||
  decodedTotpEncryptionKey.toString('base64').replace(/=+$/, '') !==
    totpEncryptionKey.replace(/=+$/, '')
) {
  throw new Error('TOTP_ENCRYPTION_KEY must be a valid base64-encoded 32-byte key')
}

// 3. Export validated configuration.
export const env = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port,
  databaseUrl,
  resendApiKey,
  emailFrom,
  appUrl,
  jwtAccessSecret,
  totpEncryptionKey: decodedTotpEncryptionKey,
}
