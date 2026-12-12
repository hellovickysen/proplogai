import { createAdminClient } from '@/lib/supabase/admin';
import { disableTips } from '@/lib/journal-activity';

export const dynamic='force-dynamic';
const headers={'Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'",'Referrer-Policy':'no-referrer','Cache-Control':'no-store'};

export function GET() {
  return new Response('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>PropLogAI journal tips</title><main style="font:17px system-ui;margin:10% auto;max-width:30rem"><h1>Journal tips</h1><p>Your newsletter and weekly review settings stay the same.</p><form method="post"><button style="font:inherit;padding:12px">Stop journal tips</button></form></main>',
    {headers:{...headers,'Content-Type':'text/html; charset=utf-8'}});
}

export async function POST(request,{params}) {
  if (!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(params.token)) return new Response(null,{status:400});
  const db=createAdminClient();
  if (!db) return new Response(null,{status:503});
  const {error}=await db.from('journal_tip_preferences').update(disableTips()).eq('revision',params.token);
  return error?new Response('Please retry.',{status:503,headers}):
    new Response('This journal tips subscription is inactive. Manage current preferences in PropLogAI Settings.',{headers});
}
