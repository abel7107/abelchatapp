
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
const router = Router()

// POST /api/auth/register
router.post('/register', createRegisterController())

// POST /api/auth/login
router.post('/login', loginController)

// POST /api/auth/verify-email
router.post('/verify-email', verifyEmailController)

// POST /api/auth/resend-verification
router.post('/resend-verification', resendVerificationController)
// POST /api/auth/login/2fa
router.post('/login', loginController)
router.post('/login/2fa', verifyTwoFactorLoginController)

export default router
