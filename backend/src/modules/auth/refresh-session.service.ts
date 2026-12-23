
import { prisma } from '../../config/database.js'

import {
  generateRefreshToken,
  hashRefreshToken,
  getRefreshTokenExpiry,
} from './refresh-token.service.js'

import { generateAccessToken } from './token.service.js'

type RefreshSessionInput = {
  refreshToken: string
  ipAddress?: string
  userAgent?: string
}

export async function rotateRefreshToken(
  input: RefreshSessionInput,
) {
  const oldTokenHash = hashRefreshToken(input.refreshToken)

  // Find the existing session and verify account availability.
  const session = await prisma.authSession.findUnique({
    where: {
      refreshTokenHash: oldTokenHash,
    },
    select: {
      id: true,
      userId: true,
      expiresAt: true,
      revokedAt: true,
      user: {
        select: {
          status: true,
          deletedAt: true,
        },
      },
    },
  })

  if (
    !session ||
    session.revokedAt ||
    session.expiresAt <= new Date() ||
    session.user.status !== 'ACTIVE' ||
    session.user.deletedAt !== null
  ) {
    return null
  }

  const newRefreshToken = generateRefreshToken()
  const newTokenHash = hashRefreshToken(newRefreshToken)
  const newExpiresAt = getRefreshTokenExpiry()
  const now = new Date()

  // Atomic compare-and-swap: only one request can rotate
  // the existing token successfully.
  const updated = await prisma.authSession.updateMany({
    where: {
      id: session.id,
      refreshTokenHash: oldTokenHash,
      revokedAt: null,
      expiresAt: {
        gt: now,
      },
    },
    data: {
      refreshTokenHash: newTokenHash,
      expiresAt: newExpiresAt,
      lastUsedAt: now,
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
    },
  })

  if (updated.count !== 1) {
    return null
  }

  const accessToken = await generateAccessToken(session.userId)

  return {
    accessToken,
    refreshToken: newRefreshToken,
    session: {
      id: session.id,
      expiresAt: newExpiresAt,
    },
  }
}

// Revoke the session associated with a refresh token.
export async function revokeRefreshSession(refreshToken: string) {
  const refreshTokenHash = hashRefreshToken(refreshToken)

  await prisma.authSession.updateMany({
    where: {
      refreshTokenHash,
      revokedAt: null,
    },
    data: {
      revokedAt: new Date(),
    },
  })
}
