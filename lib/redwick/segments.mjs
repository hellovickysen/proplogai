import { probeKey } from './worker.mjs';

const filters = {
  active: q => q,
  updates: q => q.eq('marketing_scope','updates_v1'),
  pending: q => q.is('welcome_id',null).is('last_error',null).or('job.is.null,job.eq.welcome'),
  welcome: q => q.not('welcome_id','is',null),
  launch: q => q.not('launch_id','is',null),
  errors: q => q.not('last_error','is',null),
  inactive: q => q.not('unsubscribed_at','is',null)
};

function segment(query, key) {
  return filters[key](key==='inactive' ? query : query.is('unsubscribed_at',null));
}

export async function counts(db) {
  return Object.fromEntries(await Promise.all(Object.keys(filters).map(async key => {
    const {count,error} = await segment(db.from('redwick_waitlist').select('email',{count:'exact',head:true}),key);
    return [key,error ? null : count];
  })));
}

// Webhooks may arrive out of order. A delay clears on delivery, a complaint does not.
const priority = [
  ['email.complained','Complaint'],['email.suppressed','Suppressed'],
  ['email.bounced','Bounced'],['email.failed','Failed'],
  ['email.delivered','Delivered'],['email.delivery_delayed','Delayed']
];
async function eventLabels(db, ids) {
  if (!ids.length) return new Map();
  const {data,error} = await db.from('marketing_events').select('email_id,kind')
    .in('email_id',ids).in('kind',priority.map(([kind])=>kind));
  if (error) return null;
  const labels = new Map();
  for (const [kind,label] of priority) {
    for (const event of data) {
      if (event.kind===kind && !labels.has(event.email_id)) labels.set(event.email_id,label);
    }
  }
  return labels;
}

export async function pilotStatus(db) {
  const {data,error} = await db.from('email_attempts').select('provider_id,result').eq('key_hash',probeKey).maybeSingle();
  if (error) return 'Unavailable';
  if (!data) return null;
  if (!data.provider_id) return data.result?.startsWith('provider_') ? 'Send error' : 'Unconfirmed';
  const labels = await eventLabels(db,[data.provider_id]);
  return labels ? labels.get(data.provider_id) || 'Accepted' : 'Delivery unavailable';
}

const pageSize = 50;
export async function registrations(db,key,search,page) {
  if (!Object.hasOwn(filters,key) || typeof search!=='string' || search.length>254 ||
      !Number.isInteger(page) || page<1 || page>100000) return {error:'Invalid filter.'};
  let query = segment(db.from('redwick_waitlist').select(
    'email,created_at,unsubscribed_at,welcome_id,launch_id,job,last_error,attempts,campaign_source,campaign_medium,campaign_name,marketing_scope',{count:'exact'}),key);
  const term = search.trim().toLowerCase();
  if (term) query = query.like('email','%'+term.replace(/[\\%_]/g,'\\$&')+'%');
  const {data,count,error} = await query.order('created_at',{ascending:false}).order('email')
    .range((page-1)*pageSize,page*pageSize-1);
  if (error) return {error:'Registrations unavailable. Try again.'};
  const ids = data.flatMap(row=>[row.welcome_id,row.launch_id]).filter(Boolean);
  const labels = await eventLabels(db,ids);
  const status = (id,fallback) => !id ? fallback : labels ? labels.get(id) || 'Accepted' : 'Delivery unavailable';
  const rows = data.map(row=>({
    email:row.email,joined:row.created_at,scope:row.marketing_scope || 'launch_only',
    source:row.campaign_source || 'Untracked',medium:row.campaign_medium,campaign:row.campaign_name,
    welcome:status(row.welcome_id,row.unsubscribed_at || row.job==='launch' ? '—' : row.last_error ? 'Send error' : 'Pending'),
    launch:status(row.launch_id,row.job==='launch' && row.last_error ? 'Send error' : '—'),
    issue:row.last_error ? row.last_error+' · attempts '+row.attempts : null
  }));
  return {rows,count,page,pages:Math.ceil(count/pageSize),key,search:term};
}
