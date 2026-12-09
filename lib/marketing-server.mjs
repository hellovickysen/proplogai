import { createHash } from 'node:crypto';
import { eligible, renderBroadcast } from './marketing.mjs';

export async function audience(db) {
  const rows = [];
  for (;;) {
    const {data,error} = await db.rpc('marketing_audience').range(rows.length,rows.length+499);
    if (error || !data) throw new Error('audience_unavailable');
    rows.push(...data);
    if (data.length < 500) return rows;
  }
}

export function provider(env = process.env, request = fetch) {
  if (!env.MARKETING_WEBHOOK_SECRET || !env.RESEND_MARKETING_KEY || !env.MARKETING_FROM || !env.MARKETING_POSTAL_ADDRESS ||
      env.MARKETING_FREE_PLAN_VERIFIED !== 'true' || env.MARKETING_SEND_ENABLED !== 'true') throw new Error('disabled');
  return async (path,body) => {
    await new Promise(resolve=>setTimeout(resolve,550));
    const response = await request('https://api.resend.com'+path, {
      method:body ? 'POST':'GET',signal:AbortSignal.timeout(6000),cache:'no-store',
      headers:{Authorization:'Bearer '+env.RESEND_MARKETING_KEY,'Content-Type':'application/json'},
      ...(body && {body:JSON.stringify(body)}),
    });
    if (!response.ok) throw new Error('provider_'+response.status);
    return response.json();
  };
}

export async function listContacts(api, segment) {
  const contacts = new Map();
  let after = '';
  for (;;) {
    const page = await api((segment ? '/segments/'+segment+'/contacts' : '/contacts')+'?limit=100'+after);
    if (!Array.isArray(page.data) || typeof page.has_more !== 'boolean') throw new Error('invalid_page');
    for (const row of page.data) {
      if (!row.id || !row.email || typeof row.unsubscribed !== 'boolean') throw new Error('invalid_contact');
      const email = row.email.toLowerCase();
      if (contacts.has(email)) throw new Error('duplicate_contact');
      contacts.set(email,row);
    }
    if (contacts.size>1000 || (page.has_more && contacts.size>=1000)) throw new Error('free_limit');
    if (!page.has_more) return contacts;
    if (!page.data.length) throw new Error('incomplete_page');
    after = '&after='+encodeURIComponent(page.data.at(-1).id);
  }
}

const hash = email => createHash('sha256').update(email).digest('hex');
export function reserve(known, contacts, recipients) {
  const keys = new Set([...known,...[...contacts.keys()].map(hash),...recipients.map(c=>hash(c.email))]);
  if (keys.size>1000) throw new Error('free_limit');
  return [...keys];
}

export async function runCampaign(db, job, api, env = process.env) {
  const save = async patch => {
    const {error} = await db.from('marketing_campaigns').update(patch).eq('id',job.id)
      .eq('lease',job.lease).eq('state','working').select('id').single();
    if (error) throw new Error('lost_lease');
  };
  const finish = (state,patch={}) => save({state,lease:null,lease_until:null,...patch});
  try {
    const html = renderBroadcast(job,env.MARKETING_POSTAL_ADDRESS);
    const contacts = await listContacts(api);
    const rows = await audience(db);
    const suppressed = rows.filter(c=>!c.suppressed && contacts.get(c.email)?.unsubscribed);
    for (let i=0;i<suppressed.length;i+=50) {
      const {error} = await db.from('marketing_contacts').update({suppressed:true,topics:[],source:'resend-unsubscribe'})
        .in('id',suppressed.slice(i,i+50).map(c=>c.id));
      if (error) throw new Error('suppression_failed');
    }
    const recipients = eligible(rows,job).filter(c=>!contacts.get(c.email)?.unsubscribed);
    if (!recipients.length) return await finish('cancelled',{error_code:'empty_audience'});
    if (env.VERCEL_ENV !== 'production' && recipients.some(c=>c.email!==env.EMAIL_TEST_RECIPIENT?.toLowerCase()))
      throw new Error('test_inbox_only');
    const month = new Date().toISOString().slice(0,7)+'-01';
    const used = await db.from('marketing_quota').select('email_hash',{count:'exact'}).eq('month',month);
    if (used.error || used.data.length!==used.count) throw new Error('quota_unavailable');
    const keys = reserve(used.data.map(r=>r.email_hash),contacts,recipients);
    const quota = await db.from('marketing_quota').upsert(keys.map(email_hash=>({month,email_hash})),{ignoreDuplicates:true,onConflict:'month,email_hash'});
    if (quota.error) throw new Error('quota_unavailable');
    const segment = job.segment_id || (await api('/segments',{name:'PropLogAI '+job.id})).id;
    if (!segment) throw new Error('missing_segment');
    const members = job.segment_id ? await listContacts(api,segment) : new Map();
    const expected = new Set(recipients.map(c=>c.email));
    if ([...members.keys()].some(email=>!expected.has(email))) throw new Error('audience_changed');
    const pending = recipients.filter(c=>!members.has(c.email));
    if (pending.length) {
      for (const c of pending.slice(0,15)) {
        const existing = contacts.get(c.email);
        if (existing) await api('/contacts/'+existing.id+'/segments/'+segment,{});
        else await api('/contacts',{email:c.email,segments:[{id:segment}]});
        members.set(c.email,c);
      }
      return await finish('scheduled',{segment_id:segment,synced:recipients.filter(c=>members.has(c.email)).map(c=>c.id)});
    }
    // Submit only a verified, private segment. Never retry a send with an ambiguous outcome.
    const draft = await api('/broadcasts',{segment_id:segment,from:env.MARKETING_FROM,subject:job.subject,html,send:false});
    if (!draft.id) throw new Error('missing_broadcast');
    await save({broadcast_id:draft.id});
    const current = eligible(await audience(db),job);
    if (current.length!==expected.size || current.some(c=>!expected.has(c.email))) throw new Error('audience_changed');
    await api('/broadcasts/'+draft.id+'/send',{});
    await finish('submitted',{submitted_at:new Date().toISOString(),error_code:null});
  } catch (error) {
    const safe = /^(free_limit|test_inbox_only|audience_changed|quota_unavailable|provider_\d+|suppression_failed|invalid_template)$/;
    await finish('review',{error_code:safe.test(error.message)?error.message:'verify_provider'});
  }
}
