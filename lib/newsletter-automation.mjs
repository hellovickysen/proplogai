import { series, newsletterSegment } from './newsletter-series.mjs';

const day=86400000;
const topic='PropLogAI / Weekly Trading Insights';
export const labels=['New','Observing','Engaged','Highly engaged','Quiet','Unmeasured'];
const tag=name=>'PropLogAI / Insights / '+name;
const due=i=>tag('Issue '+i+' due');
const allLabels=[...labels.map(tag),...series.map((_,i)=>due(i+1))];
export const managedSeriesTag=name=>allLabels.includes(name);

export function progress(contact,history,now=Date.now()) {
  const none=label=>({label,issue:null,tags:[]});
  if (contact.suppressed!==false || !contact.topics.includes('insights')) return none('Excluded');
  if (!history || history.revision!==contact.revision) return none('Unmeasured');
  if (history.test) return none('Test');
  let last=Date.parse(history.confirmed);
  if (!Number.isFinite(last)||last>now||!Array.isArray(history.reports)) return none('Unmeasured');
  const events=[];
  for (const [idx,r] of history.reports.entries()) {
    const at=Date.parse(r.delivered);
    if (r.issue!==idx+1 || !(at>=last && at<=now)) return none('Unmeasured');
    last=at;
    events.push({kind:'delivered',issue:r.issue,channel:'insights',at:r.delivered});
    if (r.action && Date.parse(r.at)>=last && Date.parse(r.at)<=now)
      events.push({kind:r.action,issue:r.issue,channel:'insights',at:r.at,reviewed:true});
  }
  const label=newsletterSegment({active:true,suppressed:false,topics:contact.topics,
    confirmedAt:history.confirmed,events,reportingComplete:true},now);
  const issue=history.reports.length<4 && now-last>=7*day ? history.reports.length+1 : null;
  return {label,issue,tags:[tag(label),...(issue?[due(issue)]:[])]};
}

export function reviewedReport(c,h,input,now=Date.now()) {
  if(!c || input.revision!==c.revision || !progress(c,h,now).tags.length) return null;
  const {issue,action}=input;
  if(!Number.isInteger(issue)||issue<1||issue>4||![null,'content_click','reply'].includes(action))return null;
  const prior=h.reports[issue-1];
  const delivered=Date.parse(prior?.delivered??input.delivered);
  const start=Date.parse(issue===1?h.confirmed:h.reports[issue-2]?.delivered);
  if(!(delivered>=start+7*day && delivered<=now)) return null;
  const at=Date.parse(input.at);
  if(action && !(at>=delivered && at<=now))return null;
  if(prior && (!action || prior.action==='reply' || prior.action===action))return null;
  return {contact_id:c.id,revision:c.revision,issue,delivered_at:new Date(delivered).toISOString(),
    action,action_at:action?new Date(at).toISOString():null};
}

export async function readerHistory(db) {
  const records=new Map();
  for(let offset=0;offset<11000;offset+=500) {
    const {data,error}=await db.from('newsletter_history').select('*').order('id').range(offset,offset+499);
    if(error||!data)throw Error('history_unavailable');
    for(const row of data) records.set(row.id,row);
    if(data.length<500)return records;
  }
  throw Error('free_limit');
}

const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export function issueHtml(s) {
  return '<p><img width="36" height="36" alt="" src="https://proplogai.com/api/logo"> <strong>PropLogAI · Weekly Trading Insights</strong></p>'+
    '<p>'+escape(s.body)+'</p><h2>Your two-minute exercise</h2><p>'+escape(s.prompt)+'</p>'+
    '<p>'+escape(s.close)+'</p><p><a href="'+escape(s.url)+'">'+escape(s.button)+'</a></p>'+
    '<p>Which part of that decision would you like to talk through? Reply with a sentence.</p><p>PropLogAI</p>';
}

async function list(api,kind) {
  let path='/'+kind+'?per_page=50',rows=[];
  for(let i=0;i<5;i++){
    const page=await api(path);
    if(!Array.isArray(page?.[kind])||typeof page.pagination?.has_next_page!=='boolean')throw Error('invalid_page');
    rows.push(...page[kind]);
    if(!page.pagination.has_next_page)return rows;
    if(!page.pagination.end_cursor)throw Error('invalid_page');
    path='/'+kind+'?per_page=50&after='+encodeURIComponent(page.pagination.end_cursor);
  }
  throw Error('batch_limit');
}

// One private draft per subject. Kit supplies its own default template and footer.
// An uncertain write is held for review. No send time or public post is allowed.
export async function setupKitDrafts(api,work={}) {
  work.step='tags';
  const tags=await list(api,'tags'),ids={};
  for(const name of [topic,...allLabels]) {
    const existing=tags.filter(t=>t.name===name);
    if(existing.length>1||(!existing.length&&name===topic))throw Error('tag_mismatch');
    const t=existing[0] || (await api('/tags','POST',{name})).tag;
    if(t?.name!==name||!Number.isSafeInteger(t.id)||t.id<=0)throw Error('tag_mismatch');
    ids[name]=t.id;
  }
  work.ids=ids;
  work.step='list';
  const broadcasts=await list(api,'broadcasts');
  const drafts=work.drafts=[];
  for (const [index,item] of series.entries()) {
    work.step='issue_'+(index+1);
    const matches=broadcasts.filter(b=>b.subject===item.subject);
    const existing=matches[0];
    if(matches.length>1 || (existing && (!Number.isSafeInteger(existing.id)||existing.status!=='draft'||
        existing.public!==false || existing.send_at)))throw Error('issue_conflict');
    const required=[ids[topic],ids[due(index+1)]];
    const filter=[{all:required.map(id=>({type:'tag',ids:[id]}))}];
    const correct=b=>b?.subscriber_filter?.length===1 && b.subscriber_filter[0].all?.length===2 &&
      required.every(id=>b.subscriber_filter[0].all.some(f=>f.type==='tag'&&f.ids?.length===1&&f.ids[0]===id));
    const options={subscriber_filter:filter,public:false,send_at:null};
    let id=existing?.id;
    if(!existing) {
      const result=await api('/broadcasts','POST',{...options,published_at:null,subject:item.subject,
        description:'Weekly Trading Insights · Week '+(index+1),preview_text:item.preview,content:issueHtml(item)});
      id=result?.broadcast?.id;
    } else if(!correct(existing)) {
      // Keep the already edited first issue's content, template and sender intact.
      await api('/broadcasts/'+id,'PUT',options);
    }
    if(!Number.isSafeInteger(id)||id<1)throw Error('issue_conflict');
    work.step='verify_'+id;
    const b=(await api('/broadcasts/'+id)).broadcast;
    if(!correct(b)||b?.status!=='draft'||b.send_at||b.public!==false||b.subject!==item.subject||!b.content)
      throw Error('draft_check');
    drafts.push(id);
  }
  return {drafts,ids};
}

export async function configureSeries(db,api) {
  const table=()=>db.from('newsletter_setup');
  const {data:state,error}=await table().select('state,result').eq('id',1).single();
  if(error||!state)throw Error('setup_unavailable');
  if(state.state==='ready')return state.result;
  if(state.state==='review' && state.result?.ids)return state.result;
  if(state.state!=='pending')return null;
  const {data:claim,error:failure}=await table().update({state:'working',updated_at:new Date().toISOString()})
    .eq('id',1).eq('state','pending').select('id').maybeSingle();
  if(failure||!claim)return null;
  let result;
  const work={};
  try {result=await setupKitDrafts(api,work);}
  catch(e) {
    const code=/^(kit_\d{3}|invalid_page|tag_mismatch|issue_conflict|draft_check|batch_limit)$/.test(e.message)?e.message:'setup_failed';
    await table().update({state:'review',result:{code,...work},updated_at:new Date().toISOString()}).eq('id',1);
    return work.ids?{...work,code}:null;
  }
  const saved=await table().update({state:'ready',result,updated_at:new Date().toISOString()}).eq('id',1);
  if(saved.error)throw Error('setup_unavailable');
  return result;
}
