
import { prisma } from '../../config/database.js'

import {
  verifyTwoFactorChallengeToken,
} from './token.service.js'

import {
  verifyTwoFactorCode,
} from './two-factor.service.js'

import {
  consumeTwoFactorTimeStep,
} from './two-factor-replay.service.js'

type VerifyTwoFactorLoginInput = {
  challengeToken: string
  code: string
}

export type TwoFactorLoginFailureReason =
  | 'INVALID_CHALLENGE'
  | 'INVALID_CODE'

// Complete the second authentication step.
export async function verifyTwoFactorLogin(
  input: VerifyTwoFactorLoginInput,
) {
  // 1. Verify the challenge token and extract its user ID.
  const userId = await verifyTwoFactorChallengeToken(
    input.challengeToken,
  )

  if (!userId) {
    return {
      success: false as const,
      reason: 'INVALID_CHALLENGE' as const,
    }
  }

  // 2. Retrieve the user's enabled 2FA configuration.
  const twoFactorAuth = await prisma.twoFactorAuth.findUnique({
    where: {
      userId,
    },
    select: {
      secret: true,
      enabledAt: true,
    },
  })

  if (!twoFactorAuth?.enabledAt) {
    return {
      success: false as const,
      reason: 'INVALID_CHALLENGE' as const,
    }
  }

  // 3. Verify the submitted authenticator code.
  const timeStep = await verifyTwoFactorCode(
    twoFactorAuth.secret,
    input.code,
  )

  if (timeStep === null) {
    return {
      success: false as const,
      reason: 'INVALID_CODE' as const,
    }
  }

  // 4. Atomically consume the TOTP time step.
  const accepted = await consumeTwoFactorTimeStep(
    userId,
    timeStep,
  )

  if (!accepted) {
    return {
      success: false as const,
      reason: 'INVALID_CODE' as const,
    }
  }

  // 5. Return the verified user ID.
  // The controller will create the real login session.
  return {
    success: true as const,
    userId,
  }
}
