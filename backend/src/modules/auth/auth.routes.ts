
import { Router } from 'express'

import { createRegisterController } from './auth.controller.js'

import {
  verifyEmailController,
  resendVerificationController,
} from './verification.controller.js'

import {
  loginController,
  verifyTwoFactorLoginController,
} from './login.controller.js'

import {
  refreshTokenController,
  logoutController,
} from './refresh.controller.js'

const router = Router()

router.post('/register', createRegisterController())

router.post('/login', loginController)

router.post('/login/2fa', verifyTwoFactorLoginController)

router.post('/verify-email', verifyEmailController)

router.post('/resend-verification', resendVerificationController)

router.post('/refresh', refreshTokenController)

router.post('/logout', logoutController)

export default router
