import { createAdminClient } from '@/lib/supabase/admin';
import { digestOf } from '@/lib/marketing-signup.mjs';

export const dynamic = 'force-dynamic';
function page(body,status=200) {
  return new Response('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>PropLogAI newsletter</title><main style="max-width:32rem;margin:12vh auto;padding:20px;font:17px/1.6 system-ui"><strong>PropLogAI</strong><h1>Weekly Trading Insights</h1>'+body+'</main>',
    {status,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store',
      'Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'"}});
}
export function GET() {
  return page('<p>Stop receiving this newsletter? Other email preferences will stay the same.</p><form method="post"><button style="font:inherit;padding:12px">Unsubscribe</button></form>');
}
export async function POST(request,{params}) {
  if (!/^[a-f0-9]{64}$/.test(params.token)) return page('Invalid link.',400);
  const db = createAdminClient();
  const result = await db?.rpc('leave_newsletter',{optout:digestOf(params.token)});
  if (!result || result.error) return page('Please try again later.',503);
  return page('<p>Unsubscribe request processed. Your other preferences are unchanged.</p>');
}
