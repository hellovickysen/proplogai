import { indicatorEmail } from './email.mjs';
import { name } from './product.mjs';

export const site = 'https://proplogai.com';
// The database stores offer_inr between 1 and 19998.
const maxOffer = 19998;

export function paymentPage(value) {
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' && ['rzp.io','rzp.io.in','pages.razorpay.com','razorpay.com'].includes(url.hostname)
      && !url.username && !url.password && url.pathname.length > 1) return url.href;
  } catch { /* Missing checkout configuration. */ }
  return null;
}

export function campaign(env, now = Date.now()) {
  if (env.VERCEL_ENV !== 'production' || env.REDWICK_EMAIL_ENABLED !== 'true') return null;
  if (!env.RESEND_API_KEY || !env.RESEND_FROM) throw new Error('sender_config');
  if (env.REDWICK_SALES_OPEN !== 'true') return {kind:'welcome', cutoff:null};
  if (env.REDWICK_LAUNCH_ENABLED !== 'true') return null;
  const cutoff = Date.parse(env.REDWICK_LAUNCH_AT);
  const amount = Number(env.REDWICK_EARLY_PRICE_INR);
  if (!Number.isFinite(cutoff) || !/(Z|[+-]\d\d:\d\d)$/.test(env.REDWICK_LAUNCH_AT)
    || !Number.isInteger(amount) || amount < 1 || amount > maxOffer
    || !env.RAZORPAY_KEY_ID?.startsWith('rzp_live_') || !env.RAZORPAY_KEY_SECRET
    || env.REDWICK_INDICATOR_READY !== 'true' || !paymentPage(env.REDWICK_INDICATOR_URL)) throw new Error('launch_config');
  return now < cutoff ? null : {kind:'launch',amount,cutoff:new Date(cutoff).toISOString()};
}

export function message(row, kind, heroImage) {
  const launch = kind === 'launch';
  const url = launch ? paymentPage(row.checkout_url) : site+'/redwick#community';
  if (!url) throw new Error('invalid_payment_link');
  return indicatorEmail({row,launch,site,url,heroImage});
}

export async function checkout(row,env,request=fetch) {
  if (row.checkout_url) {
    if (!paymentPage(row.checkout_url)) throw new Error('invalid_payment_link');
    return row.checkout_url;
  }
  const api = 'https://api.razorpay.com/v1/payment_links';
  const headers = {Authorization:'Basic '+Buffer.from(env.RAZORPAY_KEY_ID+':'+env.RAZORPAY_KEY_SECRET).toString('base64'),'Content-Type':'application/json'};
  const payload = {amount:row.offer_inr*100,currency:'INR',accept_partial:false,
    reference_id:row.discount_code,description:name+' — early access',
    customer:{email:row.email},notify:{sms:false,email:false},reminder_enable:false};
  const response = await request(api,{method:'POST',headers,body:JSON.stringify(payload),signal:AbortSignal.timeout(6000)});
  let link;
  if (response.ok) link = await response.json();
  else if (response.status===400) {
    // Recover a previously created link after an interrupted database write.
    const lookup = await request(api+'?reference_id='+encodeURIComponent(row.discount_code),
      {headers,cache:'no-store',signal:AbortSignal.timeout(6000)});
    if (!lookup.ok) throw new Error('payment_lookup');
    link = (await lookup.json()).payment_links?.find(l=>l.reference_id===row.discount_code);
  } else throw new Error('payment_'+response.status);
  if (!link || link.amount!==payload.amount || link.currency!=='INR' || link.reference_id!==row.discount_code ||
    link.status!=='created' || !paymentPage(link.short_url)) throw new Error('payment_mismatch');
  return link.short_url;
}
