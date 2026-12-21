
import { randomBytes, createHash } from 'node:crypto'

// Refresh tokens expire after 30 days.
export const REFRESH_TOKEN_EXPIRY_DAYS = 30

// Generate a cryptographically secure refresh token.
export function generateRefreshToken() {
  return randomBytes(32).toString('base64url')
}

// Hash the refresh token before storing it in the database.
export function hashRefreshToken(token: string) {
  return createHash('sha256')
    .update(token)
    .digest('hex')
}

// Calculate the refresh token expiration date.
export function getRefreshTokenExpiry() {
  const expiresAt = new Date()

  expiresAt.setDate(
    expiresAt.getDate() + REFRESH_TOKEN_EXPIRY_DAYS,
  )

  return expiresAt
}
