
import type { Response } from 'express'
import { env } from '../../config/env.js'

export const REFRESH_TOKEN_COOKIE_NAME = 'abelchat_refresh_token'

const cookieOptions = {
  httpOnly: true,
  secure: env.nodeEnv === 'production',
  sameSite: 'lax' as const,
  path: '/api/auth',
}

export function setRefreshTokenCookie(
  res: Response,
  refreshToken: string,
  expiresAt: Date,
) {
  res.cookie(REFRESH_TOKEN_COOKIE_NAME, refreshToken, {
    ...cookieOptions,
    expires: expiresAt,
  })
}

export function clearRefreshTokenCookie(res: Response) {
  res.clearCookie(REFRESH_TOKEN_COOKIE_NAME, cookieOptions)
}
