
import { createHash, randomBytes } from 'node:crypto'

import { prisma } from '../../config/database.js'
import { VerificationPurpose, UserStatus } from '../../generated/prisma/enums.js'

const VERIFICATION_TOKEN_EXPIRY_MINUTES = 15

export async function verifyEmailToken(token: string) {
  // 1. Hash the raw token to match the hash stored in the database.
  const tokenHash = createHash('sha256')
    .update(token)
    .digest('hex')

  const now = new Date()

  // 2. Validate and consume the token in one transaction.
  return prisma.$transaction(async (transaction) => {
    const verificationToken =
      await transaction.verificationToken.findFirst({
        where: {
          tokenHash,
          purpose: VerificationPurpose.EMAIL_VERIFICATION,
          consumedAt: null,
          expiresAt: {
            gt: now,
          },
        },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              emailVerifiedAt: true,
              status: true,
            },
          },
        },
      })

    // Use one generic result for invalid, expired, or already-used tokens.
    if (!verificationToken || !verificationToken.user.email) {
      return {
        success: false as const,
        reason: 'INVALID_TOKEN' as const,
      }
    }

    const user = verificationToken.user

    // Do not activate accounts that have been suspended or banned.
    if (
      user.status !== UserStatus.PENDING_VERIFICATION &&
      user.status !== UserStatus.ACTIVE
    ) {
      return {
        success: false as const,
        reason: 'ACCOUNT_UNAVAILABLE' as const,
      }
    }

    // 3. Atomically claim the token.
    const consumed = await transaction.verificationToken.updateMany({
      where: {
        id: verificationToken.id,
        consumedAt: null,
        expiresAt: {
          gt: now,
        },
      },
      data: {
        consumedAt: now,
      },
    })

    // Another request may have consumed this token concurrently.
    if (consumed.count !== 1) {
      return {
        success: false as const,
        reason: 'INVALID_TOKEN' as const,
      }
    }

    // 4. Record email verification and activate pending accounts.
    await transaction.user.update({
      where: {
        id: user.id,
      },
      data: {
        emailVerifiedAt: user.emailVerifiedAt ?? now,
        ...(user.status === UserStatus.PENDING_VERIFICATION
          ? { status: UserStatus.ACTIVE }
          : {}),
      },
    })

    return {
      success: true as const,
    }
  })
}

export async function createEmailVerificationToken(email: string) {
  const normalizedEmail = email.trim().toLowerCase()

  return prisma.$transaction(async (transaction) => {
    // 1. Find an account that still needs email verification.
    const user = await transaction.user.findFirst({
      where: {
        email: normalizedEmail,
        emailVerifiedAt: null,
        status: UserStatus.PENDING_VERIFICATION,
        deletedAt: null,
      },
      select: {
        id: true,
        email: true,
      },
    })

    // Do not reveal whether an account exists.
    if (!user || !user.email) {
      return null
    }

    // 2. Invalidate previous unused email-verification tokens.
    await transaction.verificationToken.updateMany({
      where: {
        userId: user.id,
        purpose: VerificationPurpose.EMAIL_VERIFICATION,
        consumedAt: null,
      },
      data: {
        consumedAt: new Date(),
      },
    })

    // 3. Generate a new cryptographically secure token.
    const token = randomBytes(32).toString('base64url')

    const tokenHash = createHash('sha256')
      .update(token)
      .digest('hex')

    const expiresAt = new Date(
      Date.now() + VERIFICATION_TOKEN_EXPIRY_MINUTES * 60 * 1000,
    )

    // 4. Store only the token hash in the database.
    await transaction.verificationToken.create({
      data: {
        userId: user.id,
        tokenHash,
        purpose: VerificationPurpose.EMAIL_VERIFICATION,
        expiresAt,
      },
    })

    // 5. Return the raw token internally for email delivery.
    return {
      email: user.email,
      token,
      expiresAt,
    }
  })
}
