'use server';

import {createClient} from '@/lib/supabase/server';
import {createAdminClient} from '@/lib/supabase/admin';
import {addressHash} from '@/lib/email-jobs.mjs';
import {tipAccount,remindersReady} from '@/lib/journal-tip-worker.mjs';
import {validReminderSelection} from '@/lib/journal-reminders.mjs';
import {revalidatePath} from 'next/cache';

export async function saveReminderChoice(input) {
  const failure={error:'Couldn’t save this choice. Refresh and try again.'};
  const choice=input?.choice;
  const selection=['enable','show','dismiss'].includes(choice);
  if(process.env.JOURNAL_TIPS_ENABLED!=='true'||(!selection&&!['app-on','app-off','later','all-six-v1'].includes(choice)))return failure;
  if(choice==='enable'&&!validReminderSelection(input.kinds))return failure;
  if((choice==='dismiss'||input?.nonce!=null) && (typeof input.nonce!=='string'||!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(input.nonce)))return failure;
  const client=createClient();
  const {data:{user}}=await client.auth.getUser();
  if(!user?.id||user.id!==input.owner||!user.email||!user.email_confirmed_at)return failure;
  const db=createAdminClient();
  if(!db)return failure;
  const args={uid:user.id,choice,account:null,zone_name:null,expected_hash:null};
  if(selection||choice==='all-six-v1') {
    if(!remindersReady(process.env)||user.email===process.env.ADMIN_EMAIL)return failure;
    const account=await tipAccount(client,user);
    if(!account || account.id!==input.account)return {error:'Your journal selection changed. Refresh before enabling reminders.'};
    const zone=input.zone;
    if(typeof zone!=='string'||zone.length>75||!/^(UTC|[A-Za-z_]+\/[A-Za-z_+0-9/-]+)$/.test(zone))return failure;
    try{new Intl.DateTimeFormat('en-US',{timeZone:zone});}catch{return failure;}
    args.account=account.id;
    args.zone_name=zone;
    args.expected_hash=addressHash(user.email);
  }
  if(selection) {
    const {data,error}=await db.rpc('journal_reminder_choice',{...args,
      kinds:choice==='enable'?input.kinds:[],nonce:input.nonce??null});
    if(error||!data)return failure;
    if(choice==='show')return data.nonce?{ok:true,nonce:data.nonce}:failure;
    if(!data.ok)return failure;
    revalidatePath('/dashboard','layout');
    return {ok:true};
  }
  const {data,error}=await db.rpc('journal_onboarding_choose',args);
  if(error||data!==true)return failure;
  revalidatePath('/dashboard','layout');
  return {ok:true};
}
