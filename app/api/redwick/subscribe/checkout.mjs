import { createHash } from 'node:crypto';
import { subscriptions, trialCheckout } from '../../../redwick/subscriptions.mjs';

function failure(code, status) {
  console.warn('Gold Pulse checkout', code);
  return Response.json({code}, {status, headers:{'Cache-Control':'no-store'}});
}

async function reserveAttempt(ip, token) {
  const key = createHash('sha256').update(ip).digest('hex');
  const response = await fetch(process.env.UPSTASH_REDIS_REST_URL + '/pipeline', {
    method:'POST',
    headers:{Authorization:'Bearer ' + process.env.UPSTASH_REDIS_REST_TOKEN, 'Content-Type':'application/json'},
    body:JSON.stringify([
      ['SET', 'gold-pulse:attempt:' + token, '1', 'NX', 'EX', 1800],
      ['INCR', 'gold-pulse:limit:' + key],
      ['EXPIRE', 'gold-pulse:limit:' + key, 300, 'NX'],
    ]),
    cache:'no-store', signal:AbortSignal.timeout(4000),
  });
  if (!response.ok) throw new Error('Limit service unavailable');
  const results = await response.json();
  return results.length === 3 && results.every(r => !r.error)
    && results[0].result === 'OK' && results[1].result <= 8;
}

async function razorpay(path, body) {
  const auth = Buffer.from(process.env.RAZORPAY_KEY_ID + ':' + process.env.RAZORPAY_KEY_SECRET).toString('base64');
  const response = await fetch('https://api.razorpay.com/v1/' + path, {
    method:body ? 'POST' : 'GET',
    headers:{Authorization:'Basic ' + auth, 'Content-Type':'application/json'},
    body:JSON.stringify(body), redirect:'error', cache:'no-store', signal:AbortSignal.timeout(8000),
  }).catch(() => null);
  if (!response) return {failure:504};
  if (!response.ok) return {failure:response.status};

  return response.json();
}

export async function checkout(request) {
  if (!['preview', 'production'].includes(process.env.VERCEL_ENV) || !trialCheckout() || request.headers.get('origin') !== new URL(request.url).origin
    || request.headers.get('content-type') !== 'application/json') return failure('GP-ORIGIN', 403);

  const {plan, username, token} = await request.json().catch(() => null) || {};
  if (!Object.hasOwn(subscriptions, plan) || typeof username !== 'string'
    || !/^[a-zA-Z0-9_-]{1,64}$/.test(username)
    || typeof token !== 'string' || !/^[a-f0-9-]{36}$/.test(token)) return failure('GP-FORM', 400);

  const {amount, cycles, planId} = subscriptions[plan];
  if (!/^plan_[a-zA-Z0-9]+$/.test(planId) || !process.env.RAZORPAY_KEY_ID
    || !process.env.RAZORPAY_KEY_SECRET || !process.env.UPSTASH_REDIS_REST_URL
    || !process.env.UPSTASH_REDIS_REST_TOKEN) return failure('GP-CONFIG', 503);

  const ip = request.headers.get('x-real-ip') || 'unknown';
  try {
    if (!await reserveAttempt(ip, token)) return failure('GP-LIMIT', 429);
  } catch {
    return failure('GP-RESERVE', 502);
  }
  const details = await razorpay('plans/' + planId);
  if (details.failure) return failure('GP-PLAN-' + details.failure, 502);
  if (details.id !== planId || details.item?.currency !== 'INR' || details.item.amount !== amount
    || details.period !== plan || details.interval !== 1) return failure('GP-PRICE', 503);

  const sub = await razorpay('subscriptions', {
    plan_id:planId, quantity:1, total_count:cycles, customer_notify:false,
    expire_by:Math.floor(Date.now()/1000) + 1800,
    notes:{product:'RedWick Gold Pulse', tradingview_username:username, billing:plan},
  });
  if (sub.failure) return failure('GP-CREATE-' + sub.failure, 502);
  if (!URL.canParse(sub.short_url)) return failure('GP-LINK', 502);
  const url = new URL(sub.short_url);
  if (sub.plan_id !== planId || sub.total_count !== cycles || sub.status !== 'created'
    || sub.quantity !== 1 || url.origin !== 'https://rzp.io' || url.username || url.password
    || url.pathname === '/') return failure('GP-REVIEW', 502);
  return Response.json({url:url.href}, {headers:{'Cache-Control':'private, no-store'}});
}
