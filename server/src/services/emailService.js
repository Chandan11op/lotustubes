import { Resend } from 'resend';
import { ENV } from '../config/env.js';

let resendClient = null;
function getClient() {
  if (!ENV.resendApiKey) return null;
  if (!resendClient) {
    resendClient = new Resend(ENV.resendApiKey);
  }
  return resendClient;
}

export function isEmailConfigured() {
  return Boolean(ENV.resendApiKey);
}

/**
 * Dispatches an honest internal notification email via Resend when configured.
 * Never simulates delivery when RESEND_API_KEY is missing.
 */
export async function sendNotificationEmail({ subject, text, replyTo }) {
  const client = getClient();
  if (!client) {
    return { status: 'not_configured', id: null };
  }
  try {
    const result = await client.emails.send({
      from: ENV.resendFromEmail,
      to: [ENV.contactNotificationEmail],
      subject,
      text,
      ...(replyTo ? { reply_to: replyTo } : {}),
    });
    if (result?.error) {
      return { status: 'failed', error: result.error.message || 'Provider error', id: null };
    }
    return { status: 'provider_accepted', id: result?.data?.id || null };
  } catch (err) {
    return { status: 'failed', error: err.message, id: null };
  }
}
