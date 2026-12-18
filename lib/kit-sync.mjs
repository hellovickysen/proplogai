import { audience } from './marketing-server.mjs';
import { eligible, topics } from './marketing.mjs';
import {configureSeries,readerHistory,progress,managedSeriesTag} from './newsletter-automation.mjs';

// Only topic and series tags belong to this integration. Product activity stays in Supabase.
const labels = Object.fromEntries(Object.entries(topics).map(([key,name])=>[key,'PropLogAI / '+name]));
const managed = new Set(Object.values(labels));
const blocked = new Set(['cancelled','bounced','complained']);
const validId = value => Number.isSafeInteger(value) && value>0;
const normalize = email => email.trim().toLowerCase();

export function kitAvailable(env=process.env) {
  return env.VERCEL_ENV==='production' && Boolean(env.KIT_API_KEY?.trim());
}

export function kitClient(env=process.env, request=fetch) {
  if (!kitAvailable(env)) throw new Error('disabled');
  let calls=0;
  return async (path,method='GET',body)=>{
    if (++calls>40) throw new Error('batch_limit');
    if (calls>1) await new Promise(resolve=>setTimeout(resolve,550));
    const response=await request('https://api.kit.com/v4'+path,{
      method,cache:'no-store',redirect:'error',signal:AbortSignal.timeout(7000),
      headers:{'X-Kit-Api-Key':env.KIT_API_KEY.trim(),'Content-Type':'application/json'},
      body:body===undefined?undefined:JSON.stringify(body)
    });
    if (!response.ok) throw new Error('kit_'+response.status);
    return response.status===204?null:response.json();
  };
}

async function subscribers(api) {
  const records=new Map(), cursors=new Set();
  let after='';
  for (;;) {
    const page=await api('/subscribers?status=all&include=tags&per_page=500'+after);
    if (!Array.isArray(page?.subscribers)||typeof page.pagination?.has_next_page!=='boolean')
      throw new Error('invalid_page');
    for (const row of page.subscribers) {
      if (!validId(row.id)||!row.email_address||!Array.isArray(row.tags)||
          row.tags.some(t=>!validId(t.id)||!t.name)||!row.state) throw new Error('invalid_contact');
      const key=normalize(row.email_address);
      if (records.has(key)) throw new Error('duplicate_contact');
      records.set(key,row);
    }
    if (!page.pagination.has_next_page) return records;
    const cursor=page.pagination.end_cursor;
    if (!cursor||cursors.has(cursor)||!page.subscribers.length) throw new Error('invalid_cursor');
    cursors.add(cursor);
    after='&after='+encodeURIComponent(cursor);
  }
}

export async function syncKit(db,api=kitClient()) {
  const remote=await subscribers(api);
  const local=await audience(db);
  const desired=new Map(), contacts=new Map(), tags=new Map();
  const stats={added:0,tagged:0,removed:0,optedOut:0,skipped:0};
  const seriesOn=process.env.VERCEL_ENV==='production' && process.env.KIT_SERIES_ENABLED==='true';
  const history=seriesOn?await readerHistory(db):null;
  for (const c of local) {
    if (!c.email||!c.revision||!Array.isArray(c.topics)||typeof c.suppressed!=='boolean'||
        contacts.has(c.email)) throw new Error('invalid_audience');
    contacts.set(c.email,c);
    const names=Object.keys(labels).filter(topic=>eligible([c],{topic,segment:'all'}).length)
      .map(topic=>labels[topic]);
    if(history && names.includes(labels.insights))names.push(...progress(c,history.get(c.id)).tags);
    if (names.length) desired.set(c.email,new Set(names));
  }
  // Process opt-outs before any additions. Never recreate a Kit unsubscribe.
  for (const [email,row] of remote) {
    const c=contacts.get(email), wanted=desired.get(email);
    const owned=t=>managed.has(t.name)||managedSeriesTag(t.name);
    const ours=row.tags.filter(owned);
    for (const t of ours) tags.set(t.name,t.id);
    if (row.state!=='active') {
      if (c && !c.suppressed && blocked.has(row.state)) {
        const {error,data}=await db.from('marketing_contacts')
          .update({suppressed:true,topics:[],source:'kit-'+row.state})
          .eq('id',c.id).eq('revision',c.revision).select('id').single();
        if (error||!data) throw new Error('consent_changed');
        stats.optedOut++;
      } else if (wanted) stats.skipped++;
      continue;
    }
    if (!wanted && ours.length && (c?.suppressed || !row.tags.some(t=>!owned(t)))) {
      await api('/subscribers/'+row.id+'/unsubscribe','POST');
      stats.optedOut++;
      continue;
    }
    for (const tag of ours) if (!wanted?.has(tag.name)) {
      await api('/tags/'+tag.id+'/subscribers/'+row.id,'DELETE');
      stats.removed++;
    }
  }
  const active=[...remote.values()].filter(r=>r.state==='active').length;
  if (active+[...desired.keys()].filter(email=>!remote.has(email)).length>10000)
    throw new Error('free_limit');
  if(seriesOn) {
    const config=await configureSeries(db,api);
    stats.series=config?(config.code?'tags_only':'ready'):'review';
    if(config) for(const [name,id] of Object.entries(config.ids)) {
      if(!Number.isSafeInteger(id)||id<=0||(tags.has(name)&&tags.get(name)!==id))throw Error('tag_mismatch');
      tags.set(name,id);
    }
  }
  for (const [email,wanted] of desired) {
    let row=remote.get(email);
    if (row && row.state!=='active') continue;
    const missing=[...wanted].filter(name=>(!managedSeriesTag(name)||tags.has(name))&&!row?.tags.some(t=>t.name===name));
    if (!missing.length) continue;
    const contact=contacts.get(email);
    const current=async()=>{
      const {data,error}=await db.from('marketing_contacts').select('revision')
        .eq('id',contact.id).eq('suppressed',false).maybeSingle();
      if (error||data?.revision!==contact.revision) throw new Error('consent_changed');
    };
    await current();
    if (!row) {
      const result=await api('/subscribers','POST',{email_address:email,state:'active'});
      row=result?.subscriber;
      if (!validId(row?.id)||normalize(row.email_address)!==email||row.state!=='active')
        throw new Error('contact_changed');
      stats.added++;
    }
    for (const name of missing) {
      if (!tags.has(name)) {
        const {tag}=await api('/tags','POST',{name});
        if (!validId(tag?.id)||tag.name!==name) throw new Error('tag_mismatch');
        tags.set(name,tag.id);
      }
      await current();
      await api('/tags/'+tags.get(name)+'/subscribers/'+row.id,'POST');
      stats.tagged++;
    }
  }
  return stats;
}
