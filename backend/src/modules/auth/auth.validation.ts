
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
