import test from 'node:test';
import assert from 'node:assert/strict';
import { sendEmail } from '../lib/mail-transport.mjs';
import { buildTrialEndingEmail, buildPaymentReceiptEmail } from '../lib/subscription-emails.js';
import { addressHash, billingEmail, deliverJob, inWeeklyWindow, outcome, weeklyMessage } from '../lib/email-jobs.mjs';

const env = { RESEND_API_KEY: 'fake', RESEND_FROM_EMAIL: 'sender@example.test', EMAIL_TEST_RECIPIENT: 'test@example.test' };
const message = { to: env.EMAIL_TEST_RECIPIENT, subject: 'Test', html: '<p>Test</p>', idempotencyKey: 'receipt/1' };

test('transport uses the legacy sender and stable key, requires an acceptance ID', async () => {
  let request;
  const result = await sendEmail(message, env, async (_, req) => {
    request = req;
    return Response.json({ id: 'accepted' });
  });
  assert.equal(result.id, 'accepted');
  assert.equal(request.headers['Idempotency-Key'], 'receipt/1');
  assert.equal(JSON.parse(request.body).from, env.RESEND_FROM_EMAIL);
  assert.equal(JSON.parse(request.body).reply_to, undefined);
  assert.equal((await sendEmail(message, env, async () => Response.json({}))).ok, false);
});

test('production replies go to Workspace support without changing the sender or recipient', async () => {
  const from = 'PropLogAI <noreply@proplogai.com>';
  const result = await sendEmail(message, { ...env, VERCEL_ENV: 'production', RESEND_FROM: from }, async (_, req) => {
    const payload = JSON.parse(req.body);
    assert.equal(payload.from, from);
    assert.deepEqual(payload.to, [message.to]);
    assert.equal(payload.reply_to, 'support@proplogai.com');
    return Response.json({ id: 'accepted' });
  });
  assert.equal(result.ok, true);
});

test('preview blocks unknown recipients and errors never expose provider text', async () => {
  let calls = 0;
  const post = async () => { calls++; return new Response('private provider data', { status: 429 }); };
  assert.equal((await sendEmail({ ...message, to: 'other@example.test' }, env, post)).code, 'recipient_blocked');
  assert.equal(calls, 0);
  const result = await sendEmail(message, env, post);
  assert.equal(result.retryable, true);
  assert.doesNotMatch(JSON.stringify(result), /private provider data/);
  assert.equal(outcome(1, result).state, 'queued');
  assert.equal(outcome(5, result).state, 'failed');
  assert.equal(outcome(1, { retryable: false }).state, 'failed');
});

test('no-card trial and currency-aware payment amounts', () => {
  const trial = buildTrialEndingEmail({ trialEndsAt: '2026-12-14T12:00:00Z' });
  assert.match(trial.html, /won't be charged/);
  assert.doesNotMatch(trial.html, /9\.99|automatically/);
  for (const [currency, amount] of [['INR', '12.34'], ['JPY', '1,234'], ['KWD', '1.234']]) {
    const receipt = buildPaymentReceiptEmail({ currency, amount: 1234 });
    assert.ok(receipt.html.replace(/\s/g, ' ').includes(currency + ' ' + amount));
  }
  assert.throws(() => buildPaymentReceiptEmail({ amount: 100 }));
});

test('weekly review respects local hours and skips empty weeks', () => {
  const monday = '2026-11-30';
  assert.equal(inWeeklyWindow(monday, 'Asia/Kolkata', new Date(monday + 'T02:29Z')), false);
  assert.equal(inWeeklyWindow(monday, 'Asia/Kolkata', new Date(monday + 'T02:30Z')), true);
  assert.equal(inWeeklyWindow(monday, 'Asia/Kolkata', new Date(monday + 'T14:30Z')), false);
  assert.equal(weeklyMessage(0, 0, 'id'), null);
  const review = weeklyMessage(5, 3, 'id');
  assert.match(review.text, /3 of 5/);
  assert.match(review.headers['List-Unsubscribe'], /unsubscribe\/id/);
});

test('duplicate billing events use the same database key without overwriting accepted records', async () => {
  const old = process.env.EMAIL_QUEUE_ENABLED;
  process.env.EMAIL_QUEUE_ENABLED = 'true';
  const keys = new Set();
  try {
    const db = { from: () => ({ upsert(row, opts) {
      assert.equal(opts.ignoreDuplicates, true);
      keys.add(row.logical_key);
      return {};
    } }) };
    assert.equal((await billingEmail(db,{id:'owner',email:message.to},'receipt','1',{})).code,'unverified');
    for (let i = 0; i < 2; i++) await billingEmail(db, { id: 'owner', email: message.to, email_confirmed_at:'yes' }, 'receipt', '1', { html: 'body' });
    assert.deepEqual([...keys], ['receipt/1']);
  } finally {
    if (old === undefined) delete process.env.EMAIL_QUEUE_ENABLED;
    else process.env.EMAIL_QUEUE_ENABLED = old;
  }
});

function fixture() {
  const user = { id: 'owner', email: message.to, email_confirmed_at: 'yes' };
  const job = { kind: 'receipt', user_id: user.id, logical_key: 'receipt/1', lease: 'lease',
    address_hash: addressHash(user.email), created_at: new Date().toISOString(), attempts: 1, payload: message };
  const rows = {
    weekly_email_preferences: { enabled: true, account_id: 'account', zone: 'UTC' },
    user_preferences: { active_account_id: 'other' },
    subscriptions: { status: 'active', razorpay_subscription_id: 'sub' },
    accounts: { id: 'other', name: 'Other' },
  };
  const db = {
    auth: { admin: { getUserById: async () => ({ data: { user } }) } },
    from(table) {
      return {
        update(data) { db.final = data; return this; },
        eq() { return this; }, select() { return this; }, single() { return {}; },
        maybeSingle() { return { data: rows[table] }; },
      };
    },
  };
  return { db, user, job, rows };
}

test('worker records acceptance, skips changed addresses and stops stale retries', async () => {
  const { db, user, job } = fixture();
  let calls = 0;
  const send = async () => { calls++; return { ok: true, id: 'provider-id' }; };
  assert.equal(await deliverJob(db, job, send), 'accepted');
  assert.equal(db.final.provider_id, 'provider-id');
  user.email = 'new@example.test';
  assert.equal(await deliverJob(db, job, send), 'skipped');
  job.created_at = '2000-01-01';
  assert.equal(await deliverJob(db, job, send), 'failed');
  assert.equal(calls, 1);
});

test('opt-out prevents delivery even for an already claimed review', async () => {
  const { db, rows, job } = fixture();
  job.kind = 'weekly';
  rows.weekly_email_preferences = null;
  let sent = false;
  assert.equal(await deliverJob(db, job, async () => { sent = true; }), 'skipped');
  assert.equal(sent, false);
});

test('a retry uses frozen counts only for the originally selected account', async () => {
  const { db, rows, job } = fixture();
  const now = new Date('2026-11-30T08:00Z');
  job.created_at = now.toISOString();
  job.kind = 'weekly';
  job.payload = { monday: '2026-11-30', revision: 'id', counts: [5, 3] };
  let calls = 0;
  const send = async message => {
    calls++;
    assert.match(message.text, /3 of 5/);
    return { ok: true, id: 'accepted' };
  };
  assert.equal(await deliverJob(db, job, send, now), 'skipped');
  rows.user_preferences.active_account_id = 'account';
  rows.accounts.id = 'account';
  assert.equal(await deliverJob(db, job, send, now), 'accepted');
  assert.equal(calls, 1);
});

test('first review uses owner, account and previous-week filters on both counts', async () => {
  const { createClient } = await import('@supabase/supabase-js');
  const { job, user } = fixture();
  const now = new Date('2026-11-30T08:00Z');
  job.created_at = now.toISOString();
  job.kind = 'weekly';
  job.payload = { monday: '2026-11-30', revision: 'id' };
  const reads = [];
  const mock = async (input, init) => {
    const url = new URL(input);
    const table = url.pathname.split('/').pop();
    if (table === 'trades') {
      reads.push(url.searchParams);
      const count = url.searchParams.get('select').includes('journal_entries') ? 2 : 4;
      return new Response(null, { headers: { 'content-range': '*/' + count } });
    }
    if (table === 'email_outbox') return Response.json({ logical_key: job.logical_key });
    const data = {
      weekly_email_preferences: { enabled: true, zone: 'UTC', account_id: 'account' },
      user_preferences: { active_account_id: 'account' },
      subscriptions: { status: 'active', razorpay_subscription_id: 'sub' },
      accounts: { id: 'account', name: 'A' },
    };
    return Response.json([data[table]]);
  };
  const db = createClient('https://example.test', 'fixture', { global: { fetch: mock }, auth: { persistSession: false } });
  db.auth.admin.getUserById = async () => ({ data: { user } });
  let sent;
  const state = await deliverJob(db, job, async msg => { sent = msg; return { ok: true, id: 'accepted' }; }, now);
  assert.equal(state, 'accepted');
  assert.equal(reads.length, 2);
  for (const params of reads) {
    assert.equal(params.get('user_id'), 'eq.owner');
    assert.equal(params.get('account_id'), 'eq.account');
    assert.deepEqual(params.getAll('trade_date'), ['gte.2026-11-23', 'lt.2026-11-30']);
  }
  assert.match(sent.text, /2 of 4/);
});
