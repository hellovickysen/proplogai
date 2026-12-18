import { createAdminClient } from '@/lib/supabase/admin';
import { provider, runCampaign } from '@/lib/marketing-server.mjs';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;
export async function GET(request) {
  const secret = process.env.MARKETING_CRON_SECRET;
  if (!secret || request.headers.get('authorization') !== 'Bearer '+secret) return new Response(null,{status:401});
  const db = createAdminClient();
  let api;
  try { api=provider(); } catch { return new Response(null,{status:503}); }
  if (!db) return new Response(null,{status:503});
  const {data,error}=await db.rpc('marketing_claim');
  if (error) return new Response(null,{status:503});
  if (data?.length) await runCampaign(db,data[0],api);
  return Response.json({processed:data.length});
}
