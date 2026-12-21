
import type { Request, Response } from 'express'
import { VerificationPurpose } from '../../generated/prisma/enums.js'

import { registerSchema } from './auth.validation.js'

import {
  registerUser,
  RegistrationConflictError,
} from './auth.service.js'

import { sendRegistrationVerification } from './verification-delivery.service.js'

export function createRegisterController() {
  return async function registerController(
    req: Request,
    res: Response,
  ) {
    // 1. Validate and normalize the incoming request.
    const validation = registerSchema.safeParse(req.body)

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: 'Invalid registration information.',
        errors: validation.error.issues.map((issue) => ({
          field: issue.path.join('.'),
          message: issue.message,
        })),
      })
    }

    // 2. SMS verification is not available yet.
    // Reject phone-only registration before creating an account.
    if (!validation.data.email) {
      return res.status(501).json({
        success: false,
        message:
          'Phone registration is not available yet. Please register with an email address.',
      })
    }

    try {
      // 3. Create the account and verification token.
      const result = await registerUser(validation.data)

      // 4. Deliver the verification email.
      try {
        await sendRegistrationVerification({
          email: result.user.email ?? undefined,
          phoneNumber: result.user.phoneNumber ?? undefined,
          token: result.verification.token,
          purpose: result.verification.purpose,
          expiresAt: result.verification.expiresAt,
        })
      } catch (deliveryError) {
        // The account already exists, but email delivery failed.
        // A resend-verification endpoint will make this recoverable.
        console.error('Verification email delivery failed:', deliveryError)

        return res.status(503).json({
          success: false,
          message:
            'Your account was created, but we could not send the verification email. Please try again later.',
        })
      }

      // 5. Return safe account information.
      return res.status(201).json({
        success: true,
        message:
          'Your account was created. Check your email to verify it.',
        data: {
          id: result.user.id,
          username: result.user.username,
          displayName: result.user.displayName,
          email: result.user.email,
          status: result.user.status,
          createdAt: result.user.createdAt,
        },
      })
    } catch (error) {
      if (error instanceof RegistrationConflictError) {
        return res.status(409).json({
          success: false,
          message: error.message,
        })
      }

      throw error
    }
  }
}
