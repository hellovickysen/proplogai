// Internal, single-use scheduler authentication is checked by the caller.
// Only the deployment's existing test inbox can receive these release samples.
import {createHash} from 'node:crypto';
import {DAY,HOUR,validAddress} from './access.mjs';
import {adminMail,alertKinds} from './admin-mail.mjs';
import {adminAddress} from './admin-worker.mjs';
import {serviceMail} from './service-mail.mjs';
import {sendEmail,isEmailConfigured} from '../mail-transport.mjs';

const digest=value=>createHash('sha256').update(value).digest('hex');
const kinds=['active','ending','ended','subscription'];

export async function accessProbe(db,mode,kind,recipientHash,env,send=sendEmail,request=fetch){
  const to=env.EMAIL_TEST_RECIPIENT?.trim().toLowerCase();
  if(env.VERCEL_ENV!=='production'||env.REDWICK_ACCESS_ENABLED!=='true'||
    env.EMAIL_LEDGER_ENABLED!=='true'||!isEmailConfigured(env)||!validAddress(to))return {test:'unconfigured'};
  const admin=alertKinds.includes(kind);
  if(!['sample','status'].includes(mode)||(!admin&&!kinds.includes(kind)))return {test:'invalid'};
  if(admin&&adminAddress(env)!==to)return {test:'wrong_inbox'};
  if(digest(to)!==recipientHash)return {test:'wrong_inbox'};
  const idempotencyKey='receipt/redwick/access-v1-sample/'+kind;
  const {data,error}=await db.from('email_attempts').select('provider_id,result')
    .eq('key_hash',digest(idempotencyKey)).maybeSingle();
  if(error)return {test:'unavailable'};
  if(data?.provider_id){
    const result=await request('https://api.resend.com/emails/'+encodeURIComponent(data.provider_id),{
      headers:{Authorization:'Bearer '+env.RESEND_API_KEY},cache:'no-store',signal:AbortSignal.timeout(6000)});
    if(!result.ok)return {test:'accepted'};
    const info=await result.json();
    return {test:'accepted',event:info.last_event,recipient:info.to?.[0]?.toLowerCase()===to};
  }
  if(data||mode!=='sample')return {test:data?.result||'ready'};
  // Stable examples keep retries identical. There is no buyer token or live CTA.
  const started=Date.parse('2027-01-04T11:00:00+05:30');
  const monthly=kind==='subscription';
  const o={id:'pay_sampleDEMO01',username:'DemoTrader',plan:monthly?'monthly':'trial',
    amount:monthly?299900:9900,paidAt:started-HOUR,started,ends:started+10*DAY,
    nextCharge:monthly?started+31*DAY:null,mail:[{kind:'paid',state:'accepted'}]};
  const msg=admin?adminMail({...o,stage:['support','expiry'].includes(kind)?'active':'ready',
    email:'buyer@example.test',issue:'missing',due:started+47*HOUR},
    {kind,due_at:new Date(started+HOUR).toISOString()}):serviceMail(o,kind,'sample');
  const notice='TEST ONLY · Fictional dates and account. No payment, subscription or access change.';
  const response=await send({to,idempotencyKey,subject:'[TEST] '+msg.subject,
    html:(admin?msg.html:msg.html.replace(/ href="[^"]+"/g,' aria-disabled="true"'))
      .replace(/(<body[^>]*>)/,'$1<div style="background:#ffe4ad;padding:15px;text-align:center;font-weight:bold">'+notice+'</div>'),
    text:notice+'\n\n'+msg.text.replace(/https:\/\/proplogai.com\/redwick\/access#sample|mailto:support@proplogai.com/g,'(disabled in test)')
  },env);
  return {test:response.ok?'accepted':response.code};
}
