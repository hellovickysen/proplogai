import { createHash } from 'node:crypto';
import { subscriptions, trialCheckout } from '../../../redwick/subscriptions.mjs';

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
  if (!response.ok) throw new Error('Checkout unavailable');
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
  });
  if (!response.ok) throw new Error('Checkout unavailable');
  return response.json();
}

export async function checkout(request) {
  if (process.env.VERCEL_ENV !== 'preview' || !trialCheckout() || request.headers.get('origin') !== new URL(request.url).origin
    || request.headers.get('content-type') !== 'application/json') return Response.json({}, {status:403});

  const {plan, username, token} = await request.json().catch(() => null) || {};
  if (!Object.hasOwn(subscriptions, plan) || typeof username !== 'string'
    || !/^[a-zA-Z0-9_-]{1,64}$/.test(username)
    || typeof token !== 'string' || !/^[a-f0-9-]{36}$/.test(token)) return Response.json({}, {status:400});

  const {amount, cycles, planId} = subscriptions[plan];
  if (!/^plan_[a-zA-Z0-9]+$/.test(planId) || !process.env.RAZORPAY_KEY_ID
    || !process.env.RAZORPAY_KEY_SECRET || !process.env.UPSTASH_REDIS_REST_URL
    || !process.env.UPSTASH_REDIS_REST_TOKEN) return Response.json({}, {status:503});

  const ip = request.headers.get('x-real-ip') || 'unknown';
  if (!await reserveAttempt(ip, token)) return Response.json({}, {status:429});
  const details = await razorpay('plans/' + planId);
  if (details.id !== planId || details.item?.currency !== 'INR' || details.item.amount !== amount
    || details.period !== plan || details.interval !== 1) return Response.json({}, {status:503});

  const sub = await razorpay('subscriptions', {
    plan_id:planId, quantity:1, total_count:cycles, customer_notify:false,
    expire_by:Math.floor(Date.now()/1000) + 1800,
    notes:{product:'RedWick Gold Pulse', tradingview_username:username, billing:plan},
  });
  const url = new URL(sub.short_url);
  if (sub.plan_id !== planId || sub.total_count !== cycles || sub.status !== 'created'
    || sub.quantity !== 1 || url.origin !== 'https://rzp.io' || url.username || url.password
    || url.pathname === '/') throw new Error('Invalid checkout');
  return Response.json({url:url.href}, {headers:{'Cache-Control':'private, no-store'}});
}
