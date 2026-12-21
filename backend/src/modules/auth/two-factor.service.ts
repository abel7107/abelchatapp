
import {
  generateSecret,
  generateURI,
  NobleCryptoPlugin,
} from 'otplib'

import { verify } from '@otplib/totp'

import {
  encryptSecret,
  decryptSecret,
} from './encryption.service.js'

// Reuse the installed cryptographic plugin for TOTP verification.
const crypto = new NobleCryptoPlugin()

// Generate a new TOTP secret and authenticator setup URI.
export function createTwoFactorSetup(label: string) {
  const secret = generateSecret({
    length: 20,
  })

  const uri = generateURI({
    issuer: 'Abelchat',
    label,
    secret,
    algorithm: 'sha1',
    digits: 6,
    period: 30,
  })

  // Never store the original secret in plaintext.
  const encryptedSecret = encryptSecret(secret)

  return {
    encryptedSecret,
    uri,
  }
}

// Verify a TOTP code and return its matched time step.
// The caller must persist this time step atomically to prevent code reuse.
export async function verifyTwoFactorCode(
  encryptedSecret: string,
  token: string,
): Promise<number | null> {
  // Validate the code format before cryptographic verification.
  if (!/^\d{6}$/.test(token)) {
    return null
  }

  // Decrypt the secret only when verification is needed.
  const secret = decryptSecret(encryptedSecret)

  const result = await verify({
    secret,
    token,
    crypto,
    digits: 6,
    period: 30,
    algorithm: 'sha1',
    epochTolerance: [30, 0],
  })

  if (!result.valid) {
    return null
  }

  // Return the exact time step so the database can prevent replay.
  return result.timeStep
}
