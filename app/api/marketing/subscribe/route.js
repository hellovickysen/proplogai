import { createAdminClient } from '@/lib/supabase/admin';
import { requestConfirmation } from '@/lib/marketing-signup.mjs';
import { checkProof, challenge, sameSite } from '@/lib/newsletter-check.mjs';
import { sendEmail } from '@/lib/mail-transport.mjs';
import { validateEmail } from '@/lib/disposable-emails';

export const fetchCache = 'force-no-store';

export async function POST(request) {
  const db = createAdminClient();
  const key=process.env.MARKETING_WEBHOOK_SECRET;
  if (!db || !key || process.env.MARKETING_SIGNUP_ENABLED !== 'true') return new Response(null,{status:503});
  if (!sameSite(request)) return new Response(null,{status:403});
  if (Number(request.headers.get('content-length'))>2048) return new Response(null,{status:413});
  if (!request.headers.get('content-type')?.includes('application/json')) return new Response(null,{status:400});
  const data = await request.json().catch(() => null);
  const email = typeof data?.email === 'string' ? data.email.trim().toLowerCase() : '';
  if (email.length > 254 || !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email)) return new Response(null,{status:400});
  if (!validateEmail(email).valid) return new Response(null,{status:422});
  if (data.website) return new Response(null,{status:400});
  const ip=(request.headers.get('x-vercel-forwarded-for') || request.headers.get('x-real-ip') || 'unknown').split(',')[0].trim();
  if (data.step==='check') return Response.json({token:challenge(email,ip,key)},{headers:{'Cache-Control':'no-store'}});
  const proof=checkProof(data.token,data.count,email,ip,key);
  if (!proof) return new Response(null,{status:403});
  const status=await requestConfirmation(db,email,ip,process.env,sendEmail,proof);
  if (status==='busy') return new Response(null,{status:429});
  if (status==='invalid') return new Response(null,{status:403});
  return new Response(null,{status:['accepted','skipped'].includes(status)?202:503});
}
