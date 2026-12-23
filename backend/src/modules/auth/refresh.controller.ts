
import type { Request, Response } from 'express'

import {
  REFRESH_TOKEN_COOKIE_NAME,
  setRefreshTokenCookie,
  clearRefreshTokenCookie,
} from './refresh-token-cookie.js'

import {
  rotateRefreshToken,
  revokeRefreshSession,
} from './refresh-session.service.js'

// POST /api/auth/refresh
export async function refreshTokenController(
  req: Request,
  res: Response,
) {
  res.setHeader('Cache-Control', 'no-store')

  const refreshToken = req.cookies?.[REFRESH_TOKEN_COOKIE_NAME]

  if (
    typeof refreshToken !== 'string' ||
    !/^[A-Za-z0-9_-]{43}$/.test(refreshToken)
  ) {
    clearRefreshTokenCookie(res)

    return res.status(401).json({
      success: false,
      message: 'Invalid or expired session.',
    })
  }

  const result = await rotateRefreshToken({
    refreshToken,
    ipAddress: req.ip,
    userAgent: req.get('user-agent'),
  })

  if (!result) {
    clearRefreshTokenCookie(res)

    return res.status(401).json({
      success: false,
      message: 'Invalid or expired session.',
    })
  }

  setRefreshTokenCookie(
    res,
    result.refreshToken,
    result.session.expiresAt,
  )

  return res.status(200).json({
    success: true,
    message: 'Session refreshed successfully.',
    data: {
      accessToken: result.accessToken,
      session: result.session,
    },
  })
}

// POST /api/auth/logout
export async function logoutController(
  req: Request,
  res: Response,
) {
  res.setHeader('Cache-Control', 'no-store')

  const refreshToken = req.cookies?.[REFRESH_TOKEN_COOKIE_NAME]

  if (typeof refreshToken === 'string') {
    await revokeRefreshSession(refreshToken)
  }

  clearRefreshTokenCookie(res)

  return res.status(200).json({
    success: true,
    message: 'Logged out successfully.',
  })
}
