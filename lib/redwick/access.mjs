// Pure order transitions shared by the admin console, queue worker and local review.
export const HOUR=3600000, DAY=24*HOUR;
export const plans={trial:'10-day trial',monthly:'Monthly',yearly:'Yearly'};
export const validName=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{1,64}$/.test(s);
export const validAddress=s=>typeof s==='string'&&s.length<=254&&/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(s);
export const money=paise=>'₹'+(paise/100).toLocaleString('en-IN');
export const dateIST=t=>new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',day:'numeric',month:'short',year:'numeric',hour:'numeric',minute:'2-digit'}).format(t)+' IST';

export function businessDue(time){
  // Count 48 hours on weekdays in India. Weekend hours do not consume the target.
  const offset=5.5*HOUR;
  let cursor=time+offset, remain=2*DAY;
  while(remain>0){
    const weekday=new Date(cursor).getUTCDay();
    const step=Math.min(remain,DAY-cursor%DAY);
    if(weekday>0&&weekday<6)remain-=step;
    cursor+=step;
  }
  return cursor-offset;
}
function schedule(o,kind,due){
  if(!o.mail.some(m=>m.kind===kind&&m.state!=='skipped'))o.mail.push({kind,due,state:'queued',tries:0,seq:o.mail.length+1});
}
function payment(o,now){
  schedule(o,!o.username?'missing':o.plan==='trial'?'paid':'subscription',now);
  if(!o.username)schedule(o,'remind',now+DAY);
}
export function createOrder(row,now=Date.now()){
  const o={...row,stage:row.reason?'review':row.username?'verify':'username',setup:'waiting',
    created:now,mail:[],history:[{at:now,action:'Recorded payment',actor:'Razorpay'}]};
  if(!row.reason)payment(o,now);
  return o;
}

// Manually verified orders start ready for a grant, without a second receipt.
export function manualOrder(input,now=Date.now()){
  const {id,plan,email,username,paidAt,subscription}=input;
  const trial=plan==='trial';
  if(input.confirmed!==true||typeof id!=='string'||!/^pay_[a-zA-Z0-9]{6,64}$/.test(id)||
    !Object.hasOwn(plans,plan)||!validAddress(email)||!validName(username)||
    !Number.isSafeInteger(paidAt)||paidAt<=0||paidAt>now||
    (!trial&&(typeof subscription!=='string'||!/^sub_[a-zA-Z0-9]{6,64}$/.test(subscription))))
    throw Error('Verify the payment and buyer details.');
  return {id,plan,amount:{trial:9900,monthly:299900,yearly:2999000}[plan],email:email.toLowerCase(),
    username,subscription:trial?null:subscription,paidAt,verifiedSource:true,manual:true,
    created:now,stage:'ready',verified:now,due:businessDue(now),setup:'waiting',mail:[],
    history:[{at:now,actor:'RedWick admin',action:'Verified existing purchase'}]};
}

export function canSendGuide(o,now){
  return o.stage==='active'&&(!o.ends||now<o.ends)&&
    !o.mail.some(m=>['active','guide'].includes(m.kind)&&(
      ['queued','sending','failed','suppressed','uncertain'].includes(m.state)||
      (m.state==='accepted'&&now-m.submitted<15*60000)));
}
export function relevant(o,m,now){
  switch(m.kind){
    case 'subscription':case 'paid': return ['verify','ready'].includes(o.stage);
    case 'missing':case 'remind':return o.stage==='username';
    case 'delay':return o.stage==='ready';
    case 'guide':case 'active':return o.stage==='active'&&(!o.ends||now<o.ends);
    case 'check':return o.stage==='active'&&o.setup==='waiting'&&(!o.ends||now<o.ends);
    case 'help':return o.stage==='active'&&o.setup==='help';
    case 'ending':return o.plan==='trial'&&o.stage==='active'&&now<o.ends&&m.due===o.ends-3*DAY;
    case 'ended':return o.stage==='expired';
    default:return false;
  }
}
export function transition(original,input,actor,now=Date.now()){
  const o=structuredClone(original);
  const {action,username,email}=input;
  const requireState=ok=>{if(!ok)throw Error('This action is not available. Refresh and check the order.');};
  if(action==='verifyPayment'){
    requireState(o.stage==='review'&&o.reviewable&&input.confirmed===true&&validAddress(email));
    requireState(!o.email||email===o.email);
    if(input.verifiedUsername){
      requireState(o.plan==='trial'&&!o.username&&validName(input.verifiedUsername));
      o.username=input.verifiedUsername;
    }
    o.email=email.toLowerCase();o.reason=null;o.verifiedSource=true;o.source='operator';o.stage=o.username?'verify':'username';
    payment(o,now);
  }else if(action==='correct'){
    requireState(['username','verify','ready'].includes(o.stage)&&validName(username)&&o.username!==username);
    o.username=username;o.stage='verify';o.verified=null;o.due=null;
    if(o.mail.some(m=>m.kind==='missing'&&m.state==='queued'))schedule(o,o.plan==='trial'?'paid':'subscription',now);
  }else if(action==='verify'){
    requireState(o.stage==='verify'&&validName(o.username)&&username===o.username&&input.confirmed===true);
    o.verified=now;o.due=businessDue(now);o.stage='ready';schedule(o,'delay',o.due);
  }else if(action==='activate'){
    requireState(o.stage==='ready'&&input.confirmed===true&&username===o.username&&(!o.periodEnd||o.periodEnd>now));
    const start=input.at??now;
    requireState(Number.isSafeInteger(start)&&start<=now&&start>=(o.manual?o.paidAt:o.verified)-60000&&
      (o.plan!=='trial'||start+10*DAY>now));
    o.started=start;o.ends=o.plan==='trial'?start+10*DAY:null;o.stage='active';
    o.guideAt=now;
    schedule(o,'active',now);
    if(!o.ends||now+DAY<o.ends-3*DAY)schedule(o,'check',Math.max(now,start)+DAY);
    if(o.ends&&o.ends-3*DAY>=now)schedule(o,'ending',o.ends-3*DAY);
  }else if(action==='guide'){
    requireState(input.confirmed===true&&canSendGuide(o,now));
    o.guideAt=now;
    o.mail.push({kind:'guide',due:now,state:'queued',tries:0,seq:o.mail.length+1});
  }else if(action==='working'||action==='help'){
    requireState(o.stage==='active'&&(!o.ends||now<o.ends)&&o.setup!==action);
    o.setup=action;
    o.issue=action==='help'?(['missing','chart','other'].includes(input.issue)?input.issue:'other'):null;
    if(action==='help')schedule(o,'help',now);
  }else if(action==='expire'){
    requireState(o.plan==='trial'&&o.stage==='active'&&now>=o.ends&&input.confirmed===true);
    o.stage='expired';schedule(o,'ended',now);
  }else if(action==='extend'){
    requireState(o.stage==='active'&&o.plan==='trial'&&Number.isSafeInteger(input.at)&&input.at>Math.max(o.ends,now)&&input.confirmed===true);
    o.ends=input.at;
    for(const m of o.mail)if(m.kind==='ending'&&m.state==='queued'){m.state='skipped';m.reason='Trial extended';}
    if(o.ends-3*DAY>=now)o.mail.push({kind:'ending',due:o.ends-3*DAY,state:'queued',tries:0,seq:o.mail.length+1});
  }else if(action==='converted'){
    requireState(o.plan==='trial'&&['active','ready','verify','username'].includes(o.stage)&&input.confirmed===true);
    o.stage='converted';
  }else if(action==='reconcile'){
    const m=o.mail.find(m=>m.seq===input.seq);
    requireState(input.confirmed===true&&m&&['uncertain','failed','suppressed'].includes(m.state));
    m.state='reviewed';m.reason='Reconciled by support';
  }else if(action==='hold'){
    requireState(!['held','converted','expired'].includes(o.stage));o.stage='held';o.reason='Manual review required';
  }else throw Error('Unknown action');
  o.history.push({at:now,action,actor});
  for(const m of o.mail)if(m.state==='queued'&&!relevant(o,m,now)){
    m.state='skipped';m.reason=action==='activate'&&['paid','subscription'].includes(m.kind)?'Combined with activation':'Order updated · '+action;
  }
  return o;
}

export function task(o,now=Date.now()){
  if(o.mail.some(m=>['failed','uncertain','suppressed'].includes(m.state)||m.state==='sending'&&m.leaseUntil<=now))return 'Delivery issue';
  if(o.stage==='active'&&o.ends&&now>=o.ends)return 'Verify expiry';
  if(o.stage==='active'&&o.setup==='help')return 'Setup help';
  if(o.stage==='ready'&&now>=o.due)return 'Overdue';
  if(o.stage==='ready'&&now-o.verified>=DAY)return 'Escalate';
  if(o.stage==='username'&&now-o.created>=2*DAY)return 'Contact buyer';
  if(o.stage==='verify'&&now-o.created>=DAY)return 'Escalate';
  return {review:'Check payment',username:'Need username',verify:'Verify username',ready:'Grant access',
    held:'On hold',expired:'Expired',converted:'Converted',active:o.plan==='trial'?'Active trial':'Active'}[o.stage];
}
export function nextRun(o){
  const dates=o.mail.flatMap(m=>m.state==='queued'?[m.retryAt||m.due]:m.state==='sending'?[m.leaseUntil]:[]);
  return dates.length?new Date(Math.min(...dates)).toISOString():null;
}
