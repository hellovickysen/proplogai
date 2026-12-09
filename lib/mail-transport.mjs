// Server only. Never expose provider responses or recipient addresses in errors.
export function isEmailConfigured(env = process.env) {
  return Boolean(env.RESEND_API_KEY && (env.RESEND_FROM || env.RESEND_FROM_EMAIL));
}

export async function sendEmail({ to, subject, html, text, idempotencyKey, headers }, env = process.env, post = fetch) {
  const fail = (code, retryable = false) => {
    console.error('[mail]', code);
    return { ok: false, code, retryable, error: 'Email could not be submitted. Please try again later.' };
  };
  if (!isEmailConfigured(env)) return fail('unconfigured');
  if (!to || !subject || !html) return fail('invalid_message');
  if (env.VERCEL_ENV !== 'production' && !(env.EMAIL_TEST_RECIPIENT &&
      env.EMAIL_TEST_RECIPIENT.toLowerCase() === to.toLowerCase())) return fail('recipient_blocked');
  try {
    const result = await post('https://api.resend.com/emails', {
      method: 'POST',
      signal: AbortSignal.timeout(8000),
      headers: {
        Authorization: 'Bearer ' + env.RESEND_API_KEY,
        'Content-Type': 'application/json',
        ...(idempotencyKey && { 'Idempotency-Key': idempotencyKey }),
      },
      body: JSON.stringify({ from: env.RESEND_FROM || env.RESEND_FROM_EMAIL,
        to: [to], subject, html, text, headers }),
    });
    if (!result.ok) return fail('provider_' + result.status,
      [408, 429].includes(result.status) || result.status >= 500);
    const { id } = await result.json();
    return typeof id === 'string' && id ? { ok: true, id } : fail('missing_id', true);
  } catch {
    return fail('transport_error', true);
  }
}
