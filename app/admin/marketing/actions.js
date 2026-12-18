'use server';
import {createClient} from '@/lib/supabase/server';
import {createAdminClient,ADMIN_EMAIL} from '@/lib/supabase/admin';
import {audience,provider} from '@/lib/marketing-server.mjs';
import {eligible,validateDraft} from '@/lib/marketing.mjs';
import {pilotAddress,requestConfirmation} from '@/lib/marketing-signup.mjs';
import {revalidatePath} from 'next/cache';
import {kitAvailable,syncKit} from '@/lib/kit-sync.mjs';
import {progress,readerHistory,reviewedReport} from '@/lib/newsletter-automation.mjs';

export async function marketingAdmin(action='load',input={}) {
  const {data:{user}} = await createClient().auth.getUser();
  if (!ADMIN_EMAIL || !user?.email_confirmed_at || user.email !== ADMIN_EMAIL) return {error:'Unauthorized.'};
  const db = createAdminClient();
  if (!db) return {error:'Database unavailable.'};
  const campaigns = () => db.from('marketing_campaigns');
  let enabled = false;
  try { provider(); enabled = !!process.env.MARKETING_CRON_SECRET; } catch {}
  try {
    if (action==='sync-kit') {
      if (!kitAvailable()) return {error:'Kit is not connected.'};
      try {
        const stats=await syncKit(db);
        revalidatePath('/admin/marketing');
        return {stats};
      } catch (error) {
        if (error.message==='free_limit') return {error:'Sync paused at the Kit free plan limit.'};
        if (error.message==='batch_limit') return {error:'Batch limit reached. Sync again before sending.'};
        return {error:'Kit sync incomplete. Check consent and the Kit connection before retrying.'};
      }
    }
    if (action==='refund') {
      if (process.env.VERCEL_ENV!=='production' || process.env.EMAIL_QUEUE_ENABLED!=='true') return {error:'Service email delivery is off.'};
      const result=await db.rpc('approve_refund_notice',{ref:input.id,expected_owner:input.owner});
      if (result.error || !result.data) return {error:'Already handled or no verified match for the original receipt. Refresh and review.'};
      revalidatePath('/admin/marketing');
      return {ok:true};
    }
    if (action==='test') {
      const email=pilotAddress();
      if (!email) return {error:'Private signup testing is unavailable.'};
      const state=await requestConfirmation(db,email,'admin-test/'+user.id);
      if (state==='accepted') return {ok:true};
      if (state==='skipped') return {error:'Already subscribed, suppressed or recently requested. No new email sent.'};
      return {error:'Submission could not be confirmed. Check Resend before retrying.'};
    }
    if (action==='report-issue') {
      const c=(await audience(db)).find(c=>c.id===input.id);
      const history=(await readerHistory(db)).get(input.id);
      const report=reviewedReport(c,history,input);
      if(!report)return {error:'Check consent, issue order and delivery and response times. Refresh before retrying.'};
      const prior=history.reports[report.issue-1];
      const table=db.from('newsletter_report');
      if(prior) {
        const update=table.update({action:report.action,action_at:report.action_at})
          .eq('contact_id',c.id).eq('revision',c.revision).eq('issue',report.issue);
        const saved=await (prior.action?update.eq('action',prior.action):update.is('action',null)).select('issue').single();
        if(saved.error)throw Error();
      } else if((await table.insert(report)).error)throw Error();
      revalidatePath('/admin/marketing');
      return {ok:true};
    }
    if (action==='load') {
      const [rows,jobs,quota,metrics,health,refunds,redwick] = await Promise.all([audience(db),
        campaigns().select('id,subject,body,topic,segment,target,selection,state,due_at,created_at,submitted_at,error_code,broadcast_id,synced')
          .order('created_at',{ascending:false}).limit(100),
        db.from('marketing_quota').select('month',{count:'exact',head:true}).eq('month',new Date().toISOString().slice(0,7)+'-01'),
        db.from('marketing_metrics').select('*'),db.from('email_health').select('*').maybeSingle(),
        db.from('refund_notice_status').select('*').order('notice_state',{nullsFirst:true}).order('recorded_at',{ascending:false}).limit(100),
        db.from('redwick_waitlist').select('email',{count:'exact',head:true}).is('unsubscribed_at',null)]);
      if (jobs.error || quota.error || metrics.error) throw new Error();
      const history=await readerHistory(db).catch(()=>null);
      if(history)for(const c of rows){
        if(c.suppressed||!c.topics.includes('insights'))continue;
        const h=history.get(c.id);
        c.newsletter={...progress(c,h),reports:h?.reports||[]};
      }
      return {redwickCount:redwick.error ? null : redwick.count,kit:kitAvailable(),refunds:refunds.data,health:health.data,pilot:pilotAddress(),rows,jobs:jobs.data.map(j=>({...j,metrics:metrics.data.find(m=>m.broadcast_id===j.broadcast_id)})),used:quota.count,enabled,signup:process.env.MARKETING_SIGNUP_ENABLED==='true'};
    }
    if (action==='draft') {
      const {subject,body,topic,segment,target}=input;
      if (!validateDraft(input)) return {error:'Check subject, message and destination. Elite upgrades require the offers topic.'};
      const selection=input.selection ?? null;
      if (selection && (!Array.isArray(selection) || !selection.length || selection.length>1000 ||
        selection.some(id=>typeof id!=='string' || !/^[a-f0-9-]{36}$/i.test(id)))) return {error:'Invalid subscriber selection.'};
      const {error}=await campaigns().insert({subject:subject.trim(),body:body.trim(),topic,segment,target,selection,created_by:user.id});
      if (error) throw new Error();
    } else if (action==='approve') {
      if (!enabled) return {error:'Sending is disabled. You can still save drafts.'};
      const {data:job}=await campaigns().select('*').eq('id',input.id).eq('state','draft').single();
      if (!job || !validateDraft(job)) throw new Error();
      const due = Date.parse(input.due);
      if (!Number.isFinite(due) || due < Date.now()-60000) return {error:'Choose a future time.'};
      const selected=eligible(await audience(db),{...job,audience:null});
      const snapshot=Object.fromEntries(selected.map(c=>[c.id,c.revision]));
      if (!selected.length || selected.length>1000) return {error:'Choose between 1 and 1,000 eligible subscribers.'};
      if (Object.keys(snapshot).length!==Object.keys(input.snapshot || {}).length ||
        selected.some(c=>input.snapshot[c.id]!==c.revision)) return {error:'Audience changed. Reload before approval.'};
      const {error}=await campaigns().update({audience:snapshot,state:'scheduled',approved_at:new Date().toISOString(),
        due_at:new Date(due).toISOString()}).eq('id',job.id).eq('state','draft').select('id').single();
      if (error) throw new Error();
    } else if (['pause','resume','cancel'].includes(action)) {
      const [state,allowed] = {pause:['paused',['scheduled']],resume:['scheduled',['paused']],
        cancel:['cancelled',['draft','paused','scheduled']]}[action];
      if (action==='resume' && !enabled) return {error:'Sending is disabled.'};
      const {error}=await campaigns().update({state}).eq('id',input.id).in('state',allowed).select('id').single();
      if (error) return {error:'This campaign has changed. Refresh to see its current state.'};
    } else return {error:'Unknown action.'};
    revalidatePath('/admin/marketing');
    return {ok:true};
  } catch { return {error:'Marketing data unavailable. Check the migration and refresh.'}; }
}
