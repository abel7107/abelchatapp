
import { Resend } from 'resend'

import { env } from '../../config/env.js'

type SendVerificationEmailInput = {
  to: string
  token: string
  expiresAt: Date
}

const resend = new Resend(env.resendApiKey)

export async function sendVerificationEmail({
  to,
  token,
  expiresAt,
}: SendVerificationEmailInput): Promise<void> {
  const verificationUrl = new URL('/verify-email', env.appUrl)

  verificationUrl.searchParams.set('token', token)

  const expiryText = expiresAt.toLocaleString('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'UTC',
  })

  const { data, error } = await resend.emails.send({
    from: env.emailFrom,
    to,
    subject: 'Verify your Abelchat email address',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto;">
        <h1>Welcome to Abelchat!</h1>
        <p>Thanks for creating an account. Verify your email address to activate your account.</p>
        <p>
          <a
            href="${verificationUrl.toString()}"
            style="display: inline-block; padding: 12px 20px; background: #6d5dfc; color: white; text-decoration: none; border-radius: 8px;"
          >
            Verify email address
          </a>
        </p>
        <p>This verification link expires at ${expiryText} UTC.</p>
        <p>If you did not create an Abelchat account, you can ignore this email.</p>
      </div>
    `,
    text: [
      'Welcome to Abelchat!',
      'Verify your email address using this link:',
      verificationUrl.toString(),
      `This link expires at ${expiryText} UTC.`,
      'If you did not create an account, you can ignore this email.',
    ].join('\n\n'),
  })

  if (error) {
    throw new Error(`Resend email delivery failed: ${error.message}`)
  }

  if (!data?.id) {
    throw new Error('Resend did not return an email ID.')
  }
}
