'use server';
import {createClient} from '@/lib/supabase/server';
import {createAdminClient} from '@/lib/supabase/admin';
import {eligibleTrial,threeDays} from '@/lib/trial-reminder.mjs';
import {addressHash} from '@/lib/email-jobs.mjs';

export async function trialReminder(enable) {
  if (process.env.VERCEL_ENV!=='production' || process.env.EMAIL_QUEUE_ENABLED!=='true') return null;
  const {data:{user}}=await createClient().auth.getUser();
  const db=createAdminClient();
  if (!db || !user) return null;
  const end=await eligibleTrial(db,user);
  if (!end) return null;
  const key='trial/'+user.id+'/'+end;
  const jobs=()=>db.from('email_outbox');
  const get=async()=>{
    const {data,error}=await jobs().select('state,attempts,address_hash').eq('logical_key',key).maybeSingle();
    if (error) throw new Error('Reminder unavailable');
    return data;
  };
  const existing=await get();
  if (existing && !['queued','skipped'].includes(existing.state)) return null;
  const due=end-threeDays;
  if (due<=Date.now() && existing?.state!=='queued') return null;
  const address_hash=addressHash(user.email);
  if (enable===true && due>Date.now()) {
    const row={logical_key:key,user_id:user.id,kind:'trial',address_hash,payload:{end},due_at:new Date(due).toISOString(),state:'queued'};
    const result=existing ? await jobs().update(row).eq('logical_key',key).eq('state','skipped').eq('attempts',0)
      : await jobs().upsert(row,{onConflict:'logical_key',ignoreDuplicates:true});
    if (result.error) throw new Error('Reminder unavailable');
  } else if (enable===false) {
    const result=await jobs().update({state:'skipped'}).eq('logical_key',key).eq('state','queued').select('state').maybeSingle();
    if (result.error || !result.data) throw new Error('Reminder already processing');
  }
  const saved=enable===undefined ? existing : await get();
  return {enabled:saved?.state==='queued',paused:saved?.state==='queued' && saved.address_hash!==address_hash,end};
}
