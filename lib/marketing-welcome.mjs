import { randomBytes } from 'node:crypto';
import { sendEmail, isEmailConfigured } from './mail-transport.mjs';
import { digestOf } from './marketing-signup.mjs';

export function welcomeMessage(id, email, token) {
  const link = 'https://proplogai.com/api/marketing/unsubscribe/' + token;
  const subject = 'Welcome to PropLogAI. Start with one trade.';
  const paragraphs = [
    'You’re subscribed to Weekly Trading Insights. Each week, you’ll get one practical idea for reviewing your trades and building discipline.',
    'Pick a trade you remember clearly. Finish these three sentences while the details are still fresh.',
    'I planned to…\nI actually…\nThe moment I changed my mind was…',
    'For example, “I planned to wait for the candle to close. I entered early. When price sped up, I worried I’d miss the move.”',
    'That last sentence gives you something specific to watch for next time. If you followed your plan, write down what helped you stick to it.',
    'The PropLogAI team',
  ];
  return { to: email, subject, idempotencyKey: 'newsletter-welcome/' + id,
    headers: { 'List-Unsubscribe': '<' + link + '>', 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
    text: paragraphs.join('\n\n') + '\n\nUnsubscribe from Weekly Trading Insights: ' + link,
    html: '<div style="max-width:540px;margin:auto;font:16px/1.65 Arial;color:#182338"><strong>PropLogAI</strong><h1 style="font-size:24px">' +
      subject + '</h1>' + paragraphs.map(p=>'<p>'+p.replaceAll('\n','<br>')+'</p>').join('') +
      '<hr><a href="' + link + '">Unsubscribe from Weekly Trading Insights</a></div>' };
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
