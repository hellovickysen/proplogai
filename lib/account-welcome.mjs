import { createHash } from 'node:crypto';
import { mail } from './branded-mail.mjs';

export function accountWelcome(user) {
  const name = user.user_metadata?.full_name || user.user_metadata?.name;
  const first = typeof name === 'string' ? name.trim().split(/\s+/)[0] : '';
  const greeting = /^[\p{L}][\p{L}\p{M}'’-]{0,29}$/u.test(first) ? 'Hi ' + first + ',' : 'Hi there,';
  return mail({
    category: 'Your account', subject: 'Welcome to PropLogAI',
    preview: 'Your account is ready. Here’s a simple way to start your journal.',
    title: 'Welcome to PropLogAI',
    blocks: [
      greeting + '\n\nYour account is ready. To start your journal, pick a trade you’ve already closed. One detail you remember clearly is enough.',
      { title: 'A prompt for your first note', copy: 'What did you see that made you enter? What would you want to remember before taking a similar trade?' },
      'Choose Log Trade in your dashboard to save your first entry. You can add more details later.',
    ],
    action: ['Open my journal', 'https://proplogai.com/dashboard'],
    note: 'You received this email because you created a PropLogAI account. If this wasn’t you, contact support.',
  });
}

// Only pass the user returned by a verified server-side Auth call. The dashboard
// retries a failed callback enqueue. The outbox primary key covers concurrent visits.
export async function queueAccountWelcome(user, createAdmin, env = process.env, now = Date.now()) {
  const launch = Date.parse(env.ACCOUNT_WELCOME_FROM);
  const joined = Date.parse(user?.created_at);
  const confirmed = Date.parse(user?.email_confirmed_at);
  if (env.VERCEL_ENV !== 'production' || env.EMAIL_QUEUE_ENABLED !== 'true' ||
      env.EMAIL_LEDGER_ENABLED !== 'true' || !user?.id || !user.email || user.is_anonymous ||
      user.invited_at || !['google','email'].includes(user.app_metadata?.provider) ||
      !(joined >= launch && joined <= now && confirmed <= now && now - confirmed < 86400000)) return;
  try {
    const db = createAdmin();
    const { error } = await db.from('email_outbox').upsert({
      logical_key: 'account-welcome/' + user.id, kind: 'account-welcome', user_id: user.id,
      address_hash: createHash('sha256').update(user.email.trim().toLowerCase()).digest('hex'),
      payload: {},
    }, { onConflict: 'logical_key', ignoreDuplicates: true }).abortSignal(AbortSignal.timeout(1800));
    if (error) throw new Error();
  } catch {
    // A mail database failure must never prevent sign-in.
    console.error('[account-welcome] enqueue unavailable');
  }
}
