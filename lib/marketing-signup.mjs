import { mail } from './branded-mail.mjs';
import { createHash, randomBytes } from 'node:crypto';
import { sendEmail, isEmailConfigured } from './mail-transport.mjs';

export const digestOf = value => createHash('sha256').update(value).digest('hex');

export function pilotAddress(env = process.env) {
  if (env.VERCEL_ENV !== 'production' || env.MARKETING_SIGNUP_ENABLED === 'true' ||
      env.MARKETING_SEND_ENABLED === 'true' || !isEmailConfigured(env)) return null;
  const email = env.EMAIL_TEST_RECIPIENT?.trim().toLowerCase();
  return email && /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email) ? email : null;
}

export async function canConfirm(db, digest, env = process.env) {
  if (env.MARKETING_SIGNUP_ENABLED === 'true') return true;
  const email = pilotAddress(env);
  if (!email) return false;
  const {data,error} = await db.from('marketing_confirmations').select('consumed')
    .eq('token_hash',digest).eq('email',email).maybeSingle();
  return !error && !!data;
}

export async function requestConfirmation(db, email, client, env = process.env, send = sendEmail) {
  const pilot = env.MARKETING_SIGNUP_ENABLED !== 'true';
  if (pilot && (!email || email !== pilotAddress(env))) return 'disabled';
  const origin = pilot ? 'https://proplogai.com' : env.NEXT_PUBLIC_APP_URL?.replace(/\/$/,'');
  if (!isEmailConfigured(env) || !origin || !/^https:\/\/[a-z0-9.-]+$/i.test(origin)) return 'disabled';
  const token = randomBytes(32).toString('hex');
  const digest = digestOf(token);
  const {data:allowed,error} = await db.rpc('marketing_request',{addr:email,client_key:digestOf(client),digest});
  if (error) return 'unavailable';
  if (!allowed) return 'skipped';
  const url = origin + '/api/marketing/confirm/' + token;
  const result = await send({to:email,idempotencyKey:'confirm/'+digest,
    ...confirmationMessage(url)},env);
  return result.ok ? 'accepted' : 'failed';
}

export function confirmationMessage(url) {
  return mail({subject:'Confirm your PropLogAI weekly subscription',category:'Weekly Trading Insights',
    title:'Confirm your subscription',preview:'One two-minute journal exercise each week.',
    blocks:['Get one free, two-minute exercise each week to review a trading decision. Confirm your email within 24 hours to start.'],
    action:['Confirm my subscription',url],note:"If you didn't sign up, ignore this message. You won't be subscribed."});
}
