import { createAdminClient } from '@/lib/supabase/admin';
import { deliverJob } from '@/lib/email-jobs.mjs';
import { isEmailConfigured } from '@/lib/mail-transport.mjs';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET(request) {
  const secret = process.env.EMAIL_CRON_SECRET;
  if (!secret || request.headers.get('authorization') !== 'Bearer ' + secret) {
    return new Response(null, { status: 401 });
  }
  const db = createAdminClient();
  if (!db || !isEmailConfigured()) return new Response(null, { status: 503 });
  const { data, error } = await db.rpc('claim_email_jobs', {
    weekly_enabled: process.env.WEEKLY_EMAIL_ENABLED === 'true',
    billing_enabled: process.env.EMAIL_QUEUE_ENABLED === 'true',
  });
  if (error) return new Response(null, { status: 503 });
  const states = [];
  for (const job of data) states.push(await deliverJob(db, job));
  return Response.json({ states });
}
