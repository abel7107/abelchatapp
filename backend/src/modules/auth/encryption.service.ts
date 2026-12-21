
import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
} from 'node:crypto'

import { env } from '../../config/env.js'

const ALGORITHM = 'aes-256-gcm'
const IV_LENGTH = 12

// Encrypt sensitive authentication data.
export function encryptSecret(plaintext: string): string {
  // Generate a unique initialization vector for every encryption.
  const iv = randomBytes(IV_LENGTH)

  const cipher = createCipheriv(
    ALGORITHM,
    env.totpEncryptionKey,
    iv,
  )

  const encrypted = Buffer.concat([
    cipher.update(plaintext, 'utf8'),
    cipher.final(),
  ])

  const authTag = cipher.getAuthTag()

  // Store version, IV, authentication tag, and ciphertext.
  return [
    'v1',
    iv.toString('base64'),
    authTag.toString('base64'),
    encrypted.toString('base64'),
  ].join(':')
}

// Decrypt previously encrypted authentication data.
export function decryptSecret(encryptedData: string): string {
  const parts = encryptedData.split(':')

  if (parts.length !== 4 || parts[0] !== 'v1') {
    throw new Error('Invalid encrypted secret format')
  }

  const [, ivEncoded, authTagEncoded, encryptedEncoded] = parts

  const iv = Buffer.from(ivEncoded, 'base64')
  const authTag = Buffer.from(authTagEncoded, 'base64')
  const encrypted = Buffer.from(encryptedEncoded, 'base64')

  if (iv.length !== IV_LENGTH || authTag.length !== 16) {
    throw new Error('Invalid encrypted secret data')
  }

  const decipher = createDecipheriv(
    ALGORITHM,
    env.totpEncryptionKey,
    iv,
  )

  decipher.setAuthTag(authTag)

  const decrypted = Buffer.concat([
    decipher.update(encrypted),
    decipher.final(),
  ])

  return decrypted.toString('utf8')
}
