
import { VerificationPurpose } from '../../generated/prisma/enums.js'

import { sendVerificationEmail } from './email.service.js'

type VerificationDeliveryInput = {
  email?: string
  phoneNumber?: string
  token: string
  purpose: VerificationPurpose
  expiresAt: Date
}

export async function sendRegistrationVerification(
  details: VerificationDeliveryInput,
): Promise<void> {
  if (
    details.purpose === VerificationPurpose.EMAIL_VERIFICATION &&
    details.email
  ) {
    await sendVerificationEmail({
      to: details.email,
      token: details.token,
      expiresAt: details.expiresAt,
    })

    return
  }

  throw new Error(
    'No supported verification delivery method is configured.',
  )
}
