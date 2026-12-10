export const site = 'https://proplogai.com';
export const fullPrice = 19999;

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
    || !Number.isInteger(amount) || amount < 1 || amount >= fullPrice
    || !env.RAZORPAY_KEY_ID?.startsWith('rzp_live_') || !env.RAZORPAY_KEY_SECRET
    || env.REDWICK_COURSE_READY !== 'true' || !paymentPage(env.REDWICK_BUNDLE_URL)) throw new Error('launch_config');
  return now < cutoff ? null : {kind:'launch',amount,cutoff:new Date(cutoff).toISOString()};
}

const escape = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const rupees = n => '₹'+n.toLocaleString('en-IN');

export function message(row, kind) {
  const launch = kind === 'launch';
  const unsubscribe = site+'/api/redwick/unsubscribe?token='+row.unsubscribe_token;
  const subject = launch ? 'RedWick is live — your lifetime bundle discount' : 'Welcome to the RedWick waitlist';
  const title = launch ? 'Your early access is ready.' : 'You’re on the list.';
  const body = launch
    ? 'Your lifetime bundle is '+rupees(row.offer_inr)+'. You save '+rupees(fullPrice-row.offer_inr)+' on the '+rupees(fullPrice)+' price. Your personal code '+row.discount_code+' is already applied to the payment link below.'
    : 'Thanks for joining the RedWick Hybrid waitlist. We’ll send your personal lifetime bundle discount and checkout link here when enrolment opens. No payment is needed today.';
  const detail = launch
    ? 'The bundle includes the indicator and course for life, 12 months of PropLogAI Elite, community access and three 30-minute individual sessions. Use your waitlist email at checkout. Reply with your payment ID and TradingView username for activation.'
    : 'While you wait, explore the Asian and New York trade replays and the planned course curriculum.';
  const url = launch ? paymentPage(row.checkout_url) : site+'/redwick#indicator';
  if (!url) throw new Error('invalid_payment_link');
  const cta = launch ? 'Get the bundle for '+rupees(row.offer_inr) : 'Explore RedWick';
  const footer = 'You joined the RedWick waitlist at PropLogAI. Trading involves risk. No payout is guaranteed.';
  return {
    to:[row.email], subject, reply_to:'support@proplogai.com',
    headers:{'List-Unsubscribe':'<'+unsubscribe+'>','List-Unsubscribe-Post':'List-Unsubscribe=One-Click'},
    text:[title,body,detail,cta+' '+url,footer,'Unsubscribe '+unsubscribe].join('\n\n'),
    html:`<div style="background:#0b0b0d;padding:30px 18px;color:#faf9f6;font:16px/1.65 Arial,sans-serif"><div style="max-width:540px;margin:auto">
      <strong style="color:#f6c574;letter-spacing:2px">REDWICK &nbsp; / &nbsp; PROPLOGAI</strong>
      <h1 style="line-height:1.15">${title}</h1><p>${escape(body)}</p><p>${escape(detail)}</p>
      <a style="display:inline-block;background:#f6c574;color:#201707;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:bold" href="${escape(url)}">${cta}</a>
      <p style="color:#bbb;font-size:12px;margin-top:32px">${footer} <a style="color:#f6c574" href="${unsubscribe}">Unsubscribe</a></p>
    </div></div>`,
  };
}

export async function send(row,kind,env,request=fetch) {
  const res = await request('https://api.resend.com/emails',{
    method:'POST',signal:AbortSignal.timeout(6000),
    headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json',
      'Idempotency-Key':'redwick-'+kind+'-'+row.discount_code},
    body:JSON.stringify({from:env.RESEND_FROM,...message(row,kind)}),
  });
  if (!res.ok) throw new Error('mail_'+res.status);
  const {id} = await res.json();
  if (!id) throw new Error('mail_no_id');
  return id;
}

export async function checkout(row,env,request=fetch) {
  if (row.checkout_url) {
    if (!paymentPage(row.checkout_url)) throw new Error('invalid_payment_link');
    return row.checkout_url;
  }
  const api = 'https://api.razorpay.com/v1/payment_links';
  const headers = {Authorization:'Basic '+Buffer.from(env.RAZORPAY_KEY_ID+':'+env.RAZORPAY_KEY_SECRET).toString('base64'),'Content-Type':'application/json'};
  const payload = {amount:row.offer_inr*100,currency:'INR',accept_partial:false,
    reference_id:row.discount_code,description:'RedWick lifetime bundle — early access',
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
