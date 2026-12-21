
import { prisma } from '../../config/database.js'

// Atomically accept a TOTP time step only if it has not been used before.
export async function consumeTwoFactorTimeStep(
  userId: string,
  timeStep: number,
): Promise<boolean> {
  const result = await prisma.twoFactorAuth.updateMany({
    where: {
      userId,
      enabledAt: {
        not: null,
      },
      OR: [
        {
          lastUsedTimeStep: null,
        },
        {
          lastUsedTimeStep: {
            lt: BigInt(timeStep),
          },
        },
      ],
    },
    data: {
      lastUsedTimeStep: BigInt(timeStep),
    },
  })

  // Exactly one updated row means this time step was accepted.
  return result.count === 1
}
