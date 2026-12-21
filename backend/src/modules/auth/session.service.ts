
import { prisma } from '../../config/database.js'

type CreateSessionInput = {
  userId: string
  refreshTokenHash: string
  expiresAt: Date
  ipAddress?: string
  userAgent?: string
}

// Create a persistent login session in PostgreSQL.
export async function createAuthSession(
  input: CreateSessionInput,
) {
  const session = await prisma.authSession.create({
    data: {
      userId: input.userId,
      refreshTokenHash: input.refreshTokenHash,
      expiresAt: input.expiresAt,
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
    },
    select: {
      id: true,
      userId: true,
      expiresAt: true,
      createdAt: true,
    },
  })

  return session
}
