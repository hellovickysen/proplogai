import { createAdminClient } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

export function GET() {
  return new Response('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>PropLogAI</title><main style="font:18px system-ui;margin:10% auto;max-width:30rem"><h1>Weekly reviews</h1><form method="post"><button style="font:inherit;padding:12px">Unsubscribe from weekly reviews</button></form></main>', {
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Referrer-Policy': 'no-referrer', 'Cache-Control': 'no-store' },
  });
}

export async function POST(request, { params }) {
  if (!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(params.token)) return new Response(null, { status: 400 });
  const db = createAdminClient();
  if (!db) return new Response(null, { status: 503 });
  const { error } = await db.from('weekly_email_preferences')
    .update({ enabled: false, changed_at: new Date().toISOString() }).eq('unsubscribe_id', params.token);
  if (error) return new Response('Please try again later.', { status: 503 });
  return new Response('This weekly review subscription is inactive. You can manage current preferences in PropLogAI Settings.');
}
