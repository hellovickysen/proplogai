import { processTips, remindersReady } from '@/lib/journal-tip-worker.mjs';
import { getUserAccess } from '@/lib/plans';
import { createAdminClient } from '@/lib/supabase/admin';
import { deliverJob } from '@/lib/email-jobs.mjs';
import { isEmailConfigured } from '@/lib/mail-transport.mjs';

export const dynamic = 'force-dynamic';
// Identical Supabase RPC POST bodies must still acquire new leases on every tick.
// Never reuse an empty batch, old lease, recipient lookup or delivery response.
export const fetchCache = 'force-no-store';
export const revalidate = 0;
export const maxDuration = 60;

export async function GET(request) {
  const secret = process.env.EMAIL_CRON_SECRET;
  const auth = request.headers.get('authorization') || '';
  const ticket = /^Bearer ([a-f0-9]{64})$/.exec(auth)?.[1];
  const authorized = secret && auth === 'Bearer ' + secret;
  if ((!authorized && !ticket) || process.env.VERCEL_ENV !== 'production') return new Response(null,{status:401});
  const db = createAdminClient();
  if (!db || !isEmailConfigured()) return new Response(null, { status: 503 });
  if (!authorized) {
    const check = await db.rpc('consume_email_tick',{ticket});
    if (check.error || check.data!==true) return new Response(null,{status:401});
  }
  const { data, error } = await db.rpc('claim_email_jobs', {
    weekly_enabled: process.env.WEEKLY_EMAIL_ENABLED === 'true',
    billing_enabled: process.env.EMAIL_QUEUE_ENABLED === 'true',
  });
  if (error) return new Response(null, { status: 503 });
  const states = [];
  for (const job of data) {
    if (states.length) await new Promise(resolve=>setTimeout(resolve,600));
    states.push(await deliverJob(db, job));
  }
  // An optional reminder never holds up a billing batch or a requested review.
  if (!data.length) {
    const tips=await processTips(db,getUserAccess).catch(()=>['review']);
    if (remindersReady(process.env)) return Response.json({states,reminders:'enabled',tips});
    if (tips.length) return Response.json({states,tips});
  }
  return Response.json({ states });
}
