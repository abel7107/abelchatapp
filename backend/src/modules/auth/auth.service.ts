
import { randomBytes, createHash } from 'node:crypto'
import argon2 from 'argon2'

import { VerificationPurpose } from '../../generated/prisma/enums.js'

import { prisma } from '../../config/database.js'
import type { RegisterInput } from './auth.validation.js'

const VERIFICATION_TOKEN_EXPIRY_MINUTES = 15

export class RegistrationConflictError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'RegistrationConflictError'
  }
}

export async function registerUser(input: RegisterInput) {
  // 1. Check whether the username or contact information is already used.
  const duplicateConditions = [
    { username: input.username },
    ...(input.email ? [{ email: input.email }] : []),
    ...(input.phoneNumber ? [{ phoneNumber: input.phoneNumber }] : []),
  ]

  const existingUser = await prisma.user.findFirst({
    where: {
      OR: duplicateConditions,
    },
    select: {
      id: true,
    },
  })

  if (existingUser) {
    throw new RegistrationConflictError(
      'An account with these registration details already exists.',
    )
  }

  // 2. Hash the password using Argon2id.
  const passwordHash = await argon2.hash(input.password, {
    type: argon2.argon2id,
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1,
  })

  // 3. Generate a cryptographically secure verification token.
  const verificationToken = randomBytes(32).toString('base64url')

  // Store only the SHA-256 hash of the token.
  const tokenHash = createHash('sha256')
    .update(verificationToken)
    .digest('hex')

  // 4. Choose the verification method.
  const verificationPurpose: VerificationPurpose = input.email
  ? VerificationPurpose.EMAIL_VERIFICATION
  : VerificationPurpose.PHONE_VERIFICATION

  const expiresAt = new Date(
    Date.now() + VERIFICATION_TOKEN_EXPIRY_MINUTES * 60 * 1000,
  )

  // 5. Create the account, credential, and verification token atomically.
  const user = await prisma.$transaction(async (transaction) => {
    const createdUser = await transaction.user.create({
      data: {
        username: input.username,
        displayName: input.displayName,
        email: input.email,
        phoneNumber: input.phoneNumber,
        status: 'PENDING_VERIFICATION',
      },
    })

    await transaction.userCredential.create({
      data: {
        userId: createdUser.id,
        passwordHash,
      },
    })

    await transaction.verificationToken.create({
      data: {
        userId: createdUser.id,
        tokenHash,
        purpose: verificationPurpose,
        expiresAt,
      },
    })

    return createdUser
  })

  // 6. Return the raw token internally for future email/SMS delivery.
  return {
    user: {
      id: user.id,
      username: user.username,
      displayName: user.displayName,
      email: user.email,
      phoneNumber: user.phoneNumber,
      status: user.status,
      createdAt: user.createdAt,
    },
    verification: {
      purpose: verificationPurpose,
      token: verificationToken,
      expiresAt,
    },
  }
}
