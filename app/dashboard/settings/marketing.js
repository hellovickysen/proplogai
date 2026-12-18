'use server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { disableTips } from '@/lib/journal-activity';
import { topics } from '@/lib/marketing.mjs';
import { welcome } from '@/lib/marketing-welcome.mjs';

export async function marketingSettings(selection,allMarketing=false) {
  const { data: {user} } = await createClient().auth.getUser();
  const db = createAdminClient();
  if (!user?.email_confirmed_at || !user.email || !db) return null;
  const email = user.email.trim().toLowerCase();
  const {data,error} = await db.from('marketing_contacts').select('topics,suppressed,user_id').eq('email',email).maybeSingle();
  if (error || (data?.user_id && data.user_id !== user.id)) return null;
  if (data?.suppressed) return {blocked:true,topics:[]};
  if (selection === undefined) return data || process.env.MARKETING_SIGNUP_ENABLED === 'true' ? {topics:data?.topics || []} : null;
  if (!Array.isArray(selection) || selection.length>6 || selection.some(t=>typeof t !== 'string' || !Object.hasOwn(topics,t))) return null;
  if (process.env.MARKETING_SIGNUP_ENABLED !== 'true' && selection.some(t=>!data?.topics.includes(t))) return null;
  const chosen = [...new Set(selection)];
  if (allMarketing===true && chosen.length===0 && process.env.JOURNAL_TIPS_ENABLED==='true') {
    const stopped=await db.from('journal_tip_preferences').update(disableTips()).eq('user_id',user.id);
    if (stopped.error) return null;
  }
  const record = {email,user_id:user.id,topics:chosen,source:'verified-settings'};
  const write = data ? db.from('marketing_contacts').update(record).eq('email',email).eq('suppressed',false)
    : db.from('marketing_contacts').insert(record);
  const result = await write.select('topics').single();
  if (!result.error && !data?.topics.includes('insights') && result.data.topics.includes('insights')) {
    await welcome(db,{email});
  }
  return result.error ? null : result.data;
}
