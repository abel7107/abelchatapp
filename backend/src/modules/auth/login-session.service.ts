
import { generateAccessToken } from './token.service.js'

import {
  generateRefreshToken,
  hashRefreshToken,
  getRefreshTokenExpiry,
} from './refresh-token.service.js'

import { createAuthSession } from './session.service.js'

type CreateLoginSessionInput = {
  userId: string
  ipAddress?: string
  userAgent?: string
}

export async function createLoginSession(
  input: CreateLoginSessionInput,
) {
  // 1. Generate both authentication tokens.
  const accessToken = await generateAccessToken(input.userId)
  const refreshToken = generateRefreshToken()

  // 2. Hash the refresh token before database storage.
  const refreshTokenHash = hashRefreshToken(refreshToken)

  // 3. Calculate session expiration.
  const expiresAt = getRefreshTokenExpiry()

  // 4. Persist the login session.
  const session = await createAuthSession({
    userId: input.userId,
    refreshTokenHash,
    expiresAt,
    ipAddress: input.ipAddress,
    userAgent: input.userAgent,
  })

  // 5. Return tokens and safe session information.
  return {
    accessToken,
    refreshToken,
    session: {
      id: session.id,
      expiresAt: session.expiresAt,
    },
  }
}
