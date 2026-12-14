import { mail } from './branded-mail.mjs';
import { randomBytes } from 'node:crypto';
import { sendEmail, isEmailConfigured } from './mail-transport.mjs';
import { digestOf } from './marketing-signup.mjs';

export function welcomeMessage(id, email, token) {
  const link = 'https://proplogai.com/api/marketing/unsubscribe/' + token;
  const subject = 'Welcome to PropLogAI. Start with one trade.';
  return {to:email,idempotencyKey:'newsletter-welcome/'+id,
    headers:{'List-Unsubscribe':'<'+link+'>','List-Unsubscribe-Post':'List-Unsubscribe=One-Click'},
    ...mail({subject,category:'Weekly Trading Insights',title:'Start with one trade',
      preview:'Your free trading journal checklist and first two-minute exercise are here.',
      action:['Open your free journal checklist','https://proplogai.com/newsletter/checklist'],
      blocks:['You’re subscribed. Each week, you’ll get one short exercise you can do in any journal.',
        'Pick a trade you remember clearly. Finish these three sentences while the details are still fresh.',
        {title:'Your first two minutes',copy:'I planned to…\nI actually…\nThe moment I changed my mind was…'},
        '“I planned to wait for the candle to close. I entered early. When price sped up, I worried I’d miss the move.”',
        'That last sentence gives you something specific to watch for next time. If you followed your plan, write down what helped.'],
      optout:['Unsubscribe from Weekly Trading Insights',link]})};
}

// Consent is already committed. Never turn a mail failure into a failed signup.
export async function welcome(db, { email, digest }, env=process.env, send=sendEmail) {
  if (env.VERCEL_ENV !== 'production' || env.MARKETING_WELCOME_ENABLED !== 'true' ||
      env.MARKETING_SIGNUP_ENABLED !== 'true' || !isEmailConfigured(env)) return;
  try {
    if (digest) {
      const row = await db.from('marketing_confirmations').select('email')
        .eq('token_hash',digest).eq('consumed',true).maybeSingle();
      if (row.error || !row.data) return;
      email = row.data.email;
    }
    if (!email) return;
    const token = randomBytes(32).toString('hex');
    const {data:id,error} = await db.rpc('claim_newsletter_welcome',{addr:email,optout:digestOf(token)});
    if (error) throw new Error();
    if (!id) return;
    const message = welcomeMessage(id,email,token);
    let state = 'review', provider_id = null;
    for (let attempt=0; attempt<2; attempt++) {
      const current = await db.from('marketing_contacts').select('topics,suppressed')
        .eq('id',id).eq('email',email).maybeSingle();
      if (current.error) break;
      if (!current.data || current.data.suppressed || !current.data.topics.includes('insights')) {
        if (!attempt) state = 'skipped';
        break;
      }
      const result = await send(message,env);
      if (result.ok) { state='submitted'; provider_id=result.id; break; }
      if (!result.retryable) break;
      if (!attempt) await new Promise(resolve=>setTimeout(resolve,650));
    }
    const saved = await db.from('marketing_welcomes').update({state,provider_id}).eq('contact_id',id);
    if (saved.error || state==='review') throw new Error();
  } catch { console.error('[welcome] review required'); }
}
