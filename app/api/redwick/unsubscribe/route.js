import { waitlistDB } from '@/lib/redwick/db';

export const dynamic = 'force-dynamic';
function token(request) {
  const value = new URL(request.url).searchParams.get('token');
  return /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(value) ? value : null;
}

function page(title, status=200, confirm=false) {
  return new Response(`<!doctype html><html lang="en"><meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>RedWick email preferences</title>
    <body style="background:#0b0b0d;color:white;font:16px system-ui;max-width:540px;margin:12vh auto;padding:24px">
      <strong style="color:#f6c574">REDWICK / PROPLOGAI</strong><h1>${title}</h1>
      ${confirm?'<form method="post"><button style="padding:14px 22px;background:#f6c574;border:0;border-radius:8px">Unsubscribe from RedWick emails</button></form>':''}
    </body></html>`,{status,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Robots-Tag':'noindex'}});
}
export function GET(request) {
  return token(request)?page('Stop RedWick waitlist emails?',200,true):page('Invalid unsubscribe link',400);
}
export async function POST(request) {
  const id = token(request);
  if (!id) return page('Invalid unsubscribe link',400);
  try {
    const {error} = await waitlistDB().from('redwick_waitlist')
      .update({unsubscribed_at:new Date().toISOString(),lease_id:null})
      .eq('unsubscribe_token',id).is('unsubscribed_at',null);
    if (error) throw error;
    return page('You’re unsubscribed from RedWick emails.');
  } catch {return page('Please try again or contact support@proplogai.com.',503);}
}
