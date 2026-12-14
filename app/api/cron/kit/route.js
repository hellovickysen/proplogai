import { createAdminClient } from '@/lib/supabase/admin';
import { kitAvailable, syncKit } from '@/lib/kit-sync.mjs';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
export const maxDuration = 60;

export async function POST(request) {
  const ticket = /^Bearer ([a-f0-9]{64})$/.exec(request.headers.get('authorization') || '')?.[1];
  if (!ticket || !kitAvailable()) return new Response(null,{status:401});
  const db=createAdminClient();
  if (!db) return new Response(null,{status:503});
  const check=await db.rpc('consume_email_tick',{ticket:'kit/'+ticket});
  if (check.error || check.data!==true) return new Response(null,{status:401});
  try {
    return Response.json(await syncKit(db));
  } catch (err) {
    const code=/^(kit_\d{3}|free_limit|batch_limit|invalid_page|invalid_contact|contact_changed|consent_changed|tag_mismatch)$/.test(err?.message)
      ? err.message : 'sync_failed';
    return Response.json({code},{status:503});
  }
}
