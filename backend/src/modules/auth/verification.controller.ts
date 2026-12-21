
import type { Request, Response } from 'express'
import { z } from 'zod'

import { verifyEmailToken, createEmailVerificationToken } from './verification.service.js'
import { sendVerificationEmail } from './email.service.js'

const verifyEmailSchema = z.object({
  token: z
    .string()
    .regex(
      /^[A-Za-z0-9_-]{43}$/,
      'Invalid verification token format.',
    ),
})

const resendVerificationSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
})

export async function verifyEmailController(
  req: Request,
  res: Response,
) {
  // 1. Validate the submitted token.
  const validation = verifyEmailSchema.safeParse(req.body)

  if (!validation.success) {
    return res.status(400).json({
      success: false,
      message: 'A valid verification token is required.',
    })
  }

  // 2. Verify and consume the token.
  const result = await verifyEmailToken(validation.data.token)

  // 3. Return a generic error for invalid, expired, or used tokens.
  if (!result.success) {
    return res.status(400).json({
      success: false,
      message: 'This verification link is invalid or has expired.',
    })
  }

  // 4. Confirm successful verification.
  return res.status(200).json({
    success: true,
    message: 'Your email has been verified successfully.',
  })
}

export async function resendVerificationController(
  req: Request,
  res: Response,
) {
  // 1. Validate the submitted email address.
  const validation = resendVerificationSchema.safeParse(req.body)

  if (!validation.success) {
    return res.status(400).json({
      success: false,
      message: 'Please provide a valid email address.',
    })
  }

  try {
    // 2. Generate a new token for an account that needs verification.
    const verification = await createEmailVerificationToken(
      validation.data.email,
    )

    // 3. Send an email only when an eligible account exists.
    if (verification) {
      await sendVerificationEmail({
        to: verification.email,
        token: verification.token,
        expiresAt: verification.expiresAt,
      })
    }
  } catch (error) {
    // Log delivery or server errors without exposing account information.
    console.error('Resend verification failed:', error)
  }

  // 4. Always return the same response to prevent account enumeration.
  return res.status(200).json({
    success: true,
    message:
      'If an account needs verification, we have sent an email with further instructions.',
  })
}
