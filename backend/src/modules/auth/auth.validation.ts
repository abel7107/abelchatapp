
import { z } from 'zod'
import { parsePhoneNumberFromString } from 'libphonenumber-js'

// Convert an empty optional field into undefined.
const emptyToUndefined = (value: unknown) => {
  if (typeof value === 'string' && value.trim() === '') {
    return undefined
  }

  return value
}

// Email: trim whitespace and store it in lowercase.
const optionalEmailSchema = z.preprocess(
  emptyToUndefined,
  z.string().trim().toLowerCase().pipe(z.email()).optional(),
)

// Phone: require an international number and normalize it to E.164.
const optionalPhoneSchema = z.preprocess(
  emptyToUndefined,
  z
    .string()
    .trim()
    .transform((value, context) => {
      const phoneNumber = parsePhoneNumberFromString(value)

      if (!phoneNumber || !phoneNumber.isValid()) {
        context.addIssue({
          code: 'custom',
          message:
            'Enter a valid phone number with its international country code.',
        })

        return z.NEVER
      }

      return phoneNumber.number
    })
    .optional(),
)

// Registration validation.
export const registerSchema = z
  .object({
    username: z
      .string()
      .trim()
      .toLowerCase()
      .min(3, 'Username must contain at least 3 characters.')
      .max(30, 'Username cannot exceed 30 characters.')
      .regex(
        /^[a-z0-9_]+$/,
        'Username can contain only letters, numbers, and underscores.',
      ),

    displayName: z
      .string()
      .trim()
      .min(1, 'Display name is required.')
      .max(50, 'Display name cannot exceed 50 characters.'),

    email: optionalEmailSchema,

    phoneNumber: optionalPhoneSchema,

    // Do not trim passwords: spaces can be intentional password characters.
    password: z
      .string()
      .min(12, 'Password must contain at least 12 characters.')
      .max(128, 'Password cannot exceed 128 characters.'),
  })
  .superRefine((data, context) => {
    if (!data.email && !data.phoneNumber) {
      context.addIssue({
        code: 'custom',
        path: ['email'],
        message: 'Provide either an email address or a phone number.',
      })
    }
  })

export type RegisterInput = z.infer<typeof registerSchema>

// Login validation.
export const loginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(1, 'Username or email is required.')
    .max(254, 'Username or email is too long.')
    .transform((value) => value.toLowerCase()),

  // Passwords must remain unchanged.
  password: z
    .string()
    .min(1, 'Password is required.')
    .max(128, 'Password cannot exceed 128 characters.'),
})


// Two-factor login verification validation.
export const twoFactorLoginSchema = z.object({
  challengeToken: z
    .string()
    .min(1, 'Authentication challenge is required.')
    .max(2048, 'Invalid authentication challenge.'),

  code: z
    .string()
    .regex(/^\d{6}$/, 'Authenticator code must contain exactly 6 digits.'),
})

export type TwoFactorLoginInput = z.infer<
  typeof twoFactorLoginSchema
>

export type LoginInput = z.infer<typeof loginSchema>
