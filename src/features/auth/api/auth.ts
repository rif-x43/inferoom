import { AuthError } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'

export const OTP_LENGTH = 6
export const OTP_RESEND_SECONDS = 60

export async function signInWithGoogle() {
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${window.location.origin}/auth/callback`,
      // Shared phones and multiple Google accounts are common; always let people pick.
      queryParams: { prompt: 'select_account' },
    },
  })
  if (error) throw error
}

export async function sendEmailOtp(email: string) {
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: true },
  })
  if (error) throw error
}

export async function verifyEmailOtp(email: string, token: string) {
  const { error } = await supabase.auth.verifyOtp({ email, token, type: 'email' })
  if (error) throw error
}

export async function signOut() {
  const { error } = await supabase.auth.signOut()
  if (error) throw error
}

const messages: Partial<Record<string, string>> = {
  otp_expired: 'That code is wrong or has expired. Check it, or send a new one.',
  over_email_send_rate_limit: 'Too many codes sent. Wait a minute, then try again.',
  over_request_rate_limit: 'Too many attempts. Wait a minute, then try again.',
  email_address_invalid: "That email address doesn't look right.",
  email_address_not_authorized:
    "Email sign-in isn't open for this address yet. Use Google instead.",
  otp_disabled: 'Email sign-in is turned off right now. Use Google instead.',
  signup_disabled: 'New sign-ups are closed right now.',
  provider_disabled: 'Google sign-in is turned off right now.',
  validation_failed: 'Check what you entered and try again.',
}

export function authErrorMessage(error: unknown): string {
  if (error instanceof AuthError && error.code) {
    const message = messages[error.code]
    if (message) return message
  }
  if (!navigator.onLine) return "You're offline. Check your connection and try again."
  return 'Sign-in failed. Please try again.'
}
