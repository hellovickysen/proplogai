import { createAdminClient } from '@/lib/supabase/admin';
import { requestConfirmation } from '@/lib/marketing-signup.mjs';

export async function POST(request) {
  const db = createAdminClient();
  if (!db || process.env.MARKETING_SIGNUP_ENABLED !== 'true') return new Response(null,{status:503});
  if (!request.headers.get('content-type')?.includes('application/json')) return new Response(null,{status:400});
  const data = await request.json().catch(() => null);
  const email = typeof data?.email === 'string' ? data.email.trim().toLowerCase() : '';
  if (email.length > 254 || !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email)) return new Response(null,{status:400});
  const ip = request.headers.get('x-vercel-forwarded-for') || request.headers.get('x-real-ip') || 'unknown';
  const status = await requestConfirmation(db,email,ip);
  return new Response(null,{status:['disabled','unavailable'].includes(status) ? 503 : 202});
}
