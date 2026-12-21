
import argon2 from 'argon2'

import { prisma } from '../../config/database.js'
import { generateTwoFactorChallengeToken } from './token.service.js'
import type { LoginInput } from './auth.validation.js'

// Possible authentication failure reasons.
export type LoginFailureReason =
  | 'INVALID_CREDENTIALS'
  | 'EMAIL_NOT_VERIFIED'
  | 'ACCOUNT_UNAVAILABLE'

// Authenticate a user using their username/email and password.
export async function authenticateUser(input: LoginInput) {
  // 1. Find the account using its username or email.
  const user = await prisma.user.findFirst({
    where: {
      OR: [
        { username: input.identifier },
        { email: input.identifier },
      ],
      deletedAt: null,
    },
    select: {
      id: true,
      username: true,
      displayName: true,
      email: true,
      phoneNumber: true,
      status: true,

      credential: {
        select: {
          passwordHash: true,
        },
      },

      twoFactorAuth: {
        select: {
          enabledAt: true,
        },
      },
    },
  })

  // 2. Reject unknown accounts or accounts without credentials.
  if (!user || !user.credential) {
    return {
      success: false as const,
      reason: 'INVALID_CREDENTIALS' as const,
    }
  }

  // 3. Verify the submitted password.
  const passwordIsValid = await argon2.verify(
    user.credential.passwordHash,
    input.password,
  )

  if (!passwordIsValid) {
    return {
      success: false as const,
      reason: 'INVALID_CREDENTIALS' as const,
    }
  }

  // 4. Require contact verification.
  if (user.status === 'PENDING_VERIFICATION') {
    return {
      success: false as const,
      reason: 'EMAIL_NOT_VERIFIED' as const,
    }
  }

  // 5. Reject suspended or banned accounts.
  if (user.status !== 'ACTIVE') {
    return {
      success: false as const,
      reason: 'ACCOUNT_UNAVAILABLE' as const,
    }
  }

  // 6. If 2FA is enabled, issue a limited challenge token.
  if (user.twoFactorAuth?.enabledAt) {
    const challengeToken =
      await generateTwoFactorChallengeToken(user.id)

    return {
      success: true as const,
      requiresTwoFactor: true as const,
      challengeToken,
    }
  }

  // 7. Return safe user information when 2FA is disabled.
  return {
    success: true as const,
    requiresTwoFactor: false as const,
    user: {
      id: user.id,
      username: user.username,
      displayName: user.displayName,
      email: user.email,
      phoneNumber: user.phoneNumber,
      status: user.status,
    },
  }
}
