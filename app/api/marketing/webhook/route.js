import {createAdminClient} from '@/lib/supabase/admin';
import {verifiedEvent} from '@/lib/marketing-webhook.mjs';

export async function POST(request) {
  const event=verifiedEvent(await request.text(),request.headers,process.env.MARKETING_WEBHOOK_SECRET);
  if (!event) return new Response(null,{status:401});
  const db=createAdminClient();
  if (!db) return new Response(null,{status:503});
  if (event.block) {
    const result=await db.from('marketing_contacts').update({suppressed:true,topics:[],source:'resend-'+event.type})
      .eq('email',event.block).eq('suppressed',false);
    if (result.error) return new Response(null,{status:503});
  }
  if (event.broadcast && event.emailId) {
    const result=await db.from('marketing_events').upsert({event_id:event.id,broadcast_id:event.broadcast,
      email_id:event.emailId,kind:event.type},{ignoreDuplicates:true,onConflict:'event_id'});
    if (result.error) return new Response(null,{status:503});
  }
  return new Response(null,{status:204});
}
