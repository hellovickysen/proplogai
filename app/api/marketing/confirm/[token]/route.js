import { canConfirm, digestOf } from '@/lib/marketing-signup.mjs';
import { createAdminClient } from '@/lib/supabase/admin';
import { welcome } from '@/lib/marketing-welcome.mjs';

export const dynamic = 'force-dynamic';
function page(content) {
  return new Response('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>PropLogAI</title><main style="font:17px/1.6 system-ui;max-width:30rem;margin:12vh auto;padding:20px"><strong>PropLogAI</strong><h1>Weekly Trading Insights</h1>'+content+'</main>',
    {headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'"}});
}
export function GET() {
  return page('<p>One email a week about journaling and discipline. Unsubscribe anytime.</p><form method="post"><button style="font:inherit;padding:12px">Confirm subscription</button></form>');
}
export async function POST(request,{params}) {
  const db = createAdminClient();
  if (!db) return new Response(null,{status:503});
  if (!/^[a-f0-9]{64}$/.test(params.token)) return new Response(null,{status:400});
  const digest = digestOf(params.token);
  if (!await canConfirm(db,digest)) return new Response(null,{status:403});
  const {data,error} = await db.rpc('marketing_confirm',{digest});
  if (error) return new Response('Please retry later.',{status:503});
  if (data) await welcome(db,{digest});
  return page(data ? '<p>Your subscription is confirmed.</p>' : '<p>This link has expired or was already used. Request a fresh link if needed.</p>');
}
