import { randomBytes, createHash } from 'node:crypto';
import { createAdminClient } from '@/lib/supabase/admin';
import { sendEmail, isEmailConfigured } from '@/lib/mail-transport.mjs';

const hash = value => createHash('sha256').update(value).digest('hex');

export async function POST(request) {
  const db = createAdminClient();
  const origin = process.env.NEXT_PUBLIC_APP_URL;
  if (!db || !isEmailConfigured() || process.env.MARKETING_SIGNUP_ENABLED !== 'true' ||
    !origin || !/^https:\/\/[a-z0-9.-]+$/i.test(origin)) return new Response(null,{status:503});
  if (!request.headers.get('content-type')?.includes('application/json')) return new Response(null,{status:400});
  const data = await request.json().catch(() => null);
  const email = typeof data?.email === 'string' ? data.email.trim().toLowerCase() : '';
  if (email.length > 254 || !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email)) return new Response(null,{status:400});
  const token = randomBytes(32).toString('hex');
  const digest = hash(token);
  const ip = request.headers.get('x-vercel-forwarded-for') || request.headers.get('x-real-ip') || 'unknown';
  const {data: allowed,error} = await db.rpc('marketing_request',{addr:email, client_key:hash(ip), digest});
  if (error) return new Response(null,{status:503});
  if (allowed) {
    const url = origin + '/api/marketing/confirm/' + token;
    const result = await sendEmail({to:email,idempotencyKey:'confirm/'+digest,
      subject:'Confirm your PropLogAI weekly subscription',
      text:'Confirm Weekly Trading Insights within 24 hours: '+url+' . Ignore this if you did not sign up.',
      html:'<h1>Weekly Trading Insights</h1><p>Get one email a week about journaling and discipline.</p><a href="'+url+'">Confirm my subscription</a><p>Expires in 24 hours. Ignore this if you did not sign up.</p>'});
    if (!result.ok) console.error('[marketing] confirmation unavailable');
  }
  return new Response(null,{status:202});
}
