
import { SignJWT, jwtVerify } from 'jose'

import { env } from '../../config/env.js'

// Convert the JWT secret into the bytes required by jose.
const jwtSecret = new TextEncoder().encode(
  env.jwtAccessSecret,
)

// Normal access tokens expire after 15 minutes.
const ACCESS_TOKEN_EXPIRY_SECONDS = 15 * 60

// A 2FA challenge is valid for only 5 minutes.
const TWO_FACTOR_CHALLENGE_EXPIRY_SECONDS = 5 * 60

const JWT_ISSUER = 'abelchat-api'
const ACCESS_TOKEN_AUDIENCE = 'abelchat-client'
const TWO_FACTOR_CHALLENGE_AUDIENCE = 'abelchat-2fa-challenge'

// Generate the normal access token used to access protected APIs.
export async function generateAccessToken(userId: string) {
  const token = await new SignJWT({})
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(`${ACCESS_TOKEN_EXPIRY_SECONDS}s`)
    .setIssuer(JWT_ISSUER)
    .setAudience(ACCESS_TOKEN_AUDIENCE)
    .sign(jwtSecret)

  return token
}

// Generate a temporary token after password verification
// when the account requires a 2FA code.
export async function generateTwoFactorChallengeToken(
  userId: string,
) {
  const token = await new SignJWT({
    purpose: '2fa-login',
  })
    .setProtectedHeader({
      alg: 'HS256',
      typ: '2FA-CHALLENGE',
    })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(
      `${TWO_FACTOR_CHALLENGE_EXPIRY_SECONDS}s`,
    )
    .setIssuer(JWT_ISSUER)
    .setAudience(TWO_FACTOR_CHALLENGE_AUDIENCE)
    .sign(jwtSecret)

  return token
}

// Verify that a submitted token is a valid 2FA login challenge.
// Return the user ID only when all challenge checks pass.
export async function verifyTwoFactorChallengeToken(
  token: string,
): Promise<string | null> {
  try {
    const { payload, protectedHeader } = await jwtVerify(
      token,
      jwtSecret,
      {
        issuer: JWT_ISSUER,
        audience: TWO_FACTOR_CHALLENGE_AUDIENCE,
        algorithms: ['HS256'],
      },
    )

    if (
      protectedHeader.typ !== '2FA-CHALLENGE' ||
      payload.purpose !== '2fa-login' ||
      typeof payload.sub !== 'string' ||
      payload.sub.length === 0
    ) {
      return null
    }

    return payload.sub
  } catch {
    // Expired, invalid, or incorrectly signed tokens are rejected.
    return null
  }
}
