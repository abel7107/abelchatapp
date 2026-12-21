
import type { Request, Response } from 'express'

import {
  loginSchema,
  twoFactorLoginSchema,
} from './auth.validation.js'

import { authenticateUser } from './login.service.js'
import { createLoginSession } from './login-session.service.js'
import { verifyTwoFactorLogin } from './two-factor-login.service.js'

function setRefreshTokenCookie(
  res: Response,
  refreshToken: string,
  expiresAt: Date,
) {
  res.cookie('abelchat_refresh_token', refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/api/auth',
    expires: expiresAt,
  })
}

// First authentication step: password.
export async function loginController(
  req: Request,
  res: Response,
) {
  const validation = loginSchema.safeParse(req.body)

  if (!validation.success) {
    return res.status(400).json({
      success: false,
      message: 'Invalid login information.',
      errors: validation.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      })),
    })
  }

  const result = await authenticateUser(validation.data)

  if (!result.success) {
    if (result.reason === 'INVALID_CREDENTIALS') {
      return res.status(401).json({
        success: false,
        message: 'Invalid username/email or password.',
      })
    }

    if (result.reason === 'EMAIL_NOT_VERIFIED') {
      return res.status(403).json({
        success: false,
        message: 'Please verify your email before logging in.',
      })
    }

    return res.status(403).json({
      success: false,
      message: 'Your account is currently unavailable.',
    })
  }

  res.setHeader('Cache-Control', 'no-store')

  // Stop here if the user must complete 2FA.
  if (result.requiresTwoFactor) {
    return res.status(200).json({
      success: true,
      requiresTwoFactor: true,
      message: 'Please enter your authenticator code.',
      data: {
        challengeToken: result.challengeToken,
      },
    })
  }

  // Create a session only when 2FA is not required.
  const loginSession = await createLoginSession({
    userId: result.user.id,
    ipAddress: req.ip,
    userAgent: req.get('user-agent'),
  })

  setRefreshTokenCookie(
    res,
    loginSession.refreshToken,
    loginSession.session.expiresAt,
  )

  return res.status(200).json({
    success: true,
    requiresTwoFactor: false,
    message: 'Authentication successful.',
    data: {
      accessToken: loginSession.accessToken,
      session: loginSession.session,
      user: result.user,
    },
  })
}

// Second authentication step: authenticator code.
export async function verifyTwoFactorLoginController(
  req: Request,
  res: Response,
) {
  const validation = twoFactorLoginSchema.safeParse(req.body)

  if (!validation.success) {
    return res.status(400).json({
      success: false,
      message: 'Invalid authentication information.',
      errors: validation.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      })),
    })
  }

  res.setHeader('Cache-Control', 'no-store')

  const result = await verifyTwoFactorLogin(validation.data)

  if (!result.success) {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired authentication challenge or code.',
    })
  }

  // Create the real session only after successful 2FA verification.
  const loginSession = await createLoginSession({
    userId: result.userId,
    ipAddress: req.ip,
    userAgent: req.get('user-agent'),
  })

  setRefreshTokenCookie(
    res,
    loginSession.refreshToken,
    loginSession.session.expiresAt,
  )

  return res.status(200).json({
    success: true,
    message: 'Authentication successful.',
    data: {
      accessToken: loginSession.accessToken,
      session: loginSession.session,
    },
  })
}
