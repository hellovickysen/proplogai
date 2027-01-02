'use client';
import {useState,useEffect} from 'react';
import {task,plans,dateIST,DAY,HOUR,money,transition,validName,validAddress,relevant,manualOrder,canSendGuide} from '../../../../lib/redwick/access.mjs';
import {subjects,serviceMail} from '../../../../lib/redwick/service-mail.mjs';
import {SetupCard} from '../../../redwick/access/Portal';
import {accessPeriod,profileUrl,scriptUrl} from '../../../../lib/redwick/tradingview.mjs';
import c from './console.module.css';

const labels={active:'Access granted + guide',guide:'Resend setup guide',ending:'3 days left',ended:'Trial expired',subscription:'Subscription confirmed',paid:'Trial payment received',missing:'Username needed',remind:'Username reminder',delay:'Activation delayed',check:'Setup check',help:'Support request'};
const groups=['All orders','Awaiting access','Needs attention','Active access'];
const attention=['Overdue','Escalate','Delivery issue','Setup help','Check payment','Contact buyer','Verify expiry','On hold'];
const inGroup=(o,i,now)=>!i||[false,['verify','ready','username'].includes(o.stage),attention.includes(task(o,now)),o.stage==='active'&&(!o.ends||o.ends>now)][i];
const tone=(o,now)=>attention.includes(task(o,now))?c.alert:o.stage==='active'?c.good:c.wait;
const when=t=>t?dateIST(t):'—';
const inputTime=t=>new Date(t+5.5*HOUR).toISOString().slice(0,16);
const fromTime=str=>Date.parse(str+':00+05:30');
const details={missing:'Gold Pulse is missing',chart:'Cannot add to chart',other:'Other issue'};

function AddPurchase({now,add,busy,note}){
  const [plan,choosePlan]=useState('trial');
  return <form className={c.entry} onSubmit={event=>{
    event.preventDefault();
    const fields=Object.fromEntries(new FormData(event.currentTarget));
    add({...fields,paidAt:fromTime(fields.paidAt),confirmed:fields.confirm==='on'});
  }}>
    <h2>Add verified purchase</h2>
    <p>Use this for a purchase missing from the list. Saving it won’t send an email. Open the saved order to confirm access and send the guide.</p>
    <div className={c.data}>
      <label>Purchase email<input required name="email" type="email" placeholder="buyer@example.com"/></label>
      <label>TradingView username<input required name="username" maxLength={64} placeholder="Exact profile username"/></label>
      <label>Plan<select name="plan" value={plan} onChange={e=>choosePlan(e.target.value)}>
        <option value="trial">10-day trial · ₹99</option><option value="monthly">Monthly · ₹2,999</option><option value="yearly">Yearly · ₹29,990</option></select></label>
      <label>Payment time · IST<input required name="paidAt" type="datetime-local" max={inputTime(now)}/></label>
      <label>Razorpay payment ID<input required name="id" placeholder="pay_…" pattern="pay_[a-zA-Z0-9]{6,64}"/></label>
      {plan!=='trial'&&<label>Razorpay subscription ID<input required name="subscription" placeholder="sub_…" pattern="sub_[a-zA-Z0-9]{6,64}"/></label>}
    </div>
    <label className={c.check}><input type="checkbox" required name="confirm"/>I checked the captured payment, plan, buyer and TradingView username. There is no refund or replacement.</label>
    <button className={c.primary} disabled={busy}>Save verified purchase</button>
    <p role="status">{note}</p>
  </form>;
}

function GuidePreview({order,kind,preview}){
  const msg=serviceMail(order,kind,'preview');
  return <details className={c.preview}>
    <summary>Preview email to {order.email}</summary>
    <p><b>{msg.subject}</b></p>
    <iframe title="Personalized guide" sandbox="" srcDoc={disabledHTML(msg,preview)}/>
  </details>;
}
function disabledHTML(message,preview){
  return message.html.replace(/ href="[^"]+"/g,' aria-disabled="true"').replace('https://proplogai.com/redwick/logo.png',preview?window.reviewLogo:'/redwick/logo.png');
}

function CopyValue({label,value}){
  const [feedback,report]=useState('');
  useEffect(()=>{if(!feedback)return;const timer=setTimeout(()=>report(''),2500);return ()=>clearTimeout(timer);},[feedback]);
  return <button type="button" className={c.copy} onClick={async()=>{
    try{await navigator.clipboard.writeText(value);report('Copied');}
    catch{report('Select and copy');}
  }} title={value}>
    <svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <rect x="6" y="6" width="11" height="12" rx="2"/><path d="M13 4V3a1 1 0 0 0-1-1H4a2 2 0 0 0-2 2v8a1 1 0 0 0 1 1h1"/>
    </svg><span aria-live="polite">{feedback||label}</span>
  </button>;
}

function TradingViewPanel({o,start,time,validTime,now,simulate,busy}){
  if(!profileUrl(o.username)||!['verify','ready','active','expired'].includes(o.stage))return null;
  const ready=o.stage==='ready';
  const period=accessPeriod(o,o.started||(ready?time?validTime?start:null:fromTime(inputTime(now)):null));
  const estimate=period?.source==='estimate';
  const label=estimate?'Estimated end':period?.source==='billing'?'Paid through':ready&&!time?'If granted now':'Access ends';
  const elapsed=period?.end<=now;
  const hint=estimate?'Confirm the paid period in Razorpay before setting an expiry.':
    elapsed?'Check for a renewal or replacement before removing access.':
    o.stage==='verify'?'Match the profile to the buyer before granting access.':
    ready?'Choose Manage access on the script page. Set the expiry and confirm the grant below.':
    'Check the saved date against TradingView before making changes.';
  return <div className={c.tv}>
    <div className={c.flex}><strong>TradingView</strong><small className={c.mode}>Manual · API off</small></div>
    <div className={c.resource}><div><small>Account</small>
      <a href={profileUrl(o.username)} target="_blank" rel="noopener noreferrer">{o.username} ↗</a></div>
      <CopyValue value={o.username} label="Copy username"/></div>
    {period&&<div className={c.resource}><div><small>{label}</small>
      <b>{dateIST(period.end)}</b></div>
      {!estimate&&<CopyValue key={period.end} value={dateIST(period.end)} label="Copy expiry"/>}</div>}
    <a className={c.open} href={scriptUrl} target="_blank" rel="noopener noreferrer">Open Gold Pulse ↗</a>
    <p>{hint}</p>
    {simulate&&period&&!estimate&&!elapsed&&<div className={c.trials}>
      {ready&&<button type="button" className={c.sim} disabled={busy}
        onClick={()=>simulate({action:'simulate',intent:'grant'})}>Simulate API grant →</button>}
      {o.stage==='active'&&<>
        {o.plan!=='trial'&&<button type="button" className={c.sim} disabled={busy}
          onClick={()=>simulate({action:'simulate',intent:'renew'})}>Simulate renewal →</button>}
        <button type="button" className={c.sim} disabled={busy}
          onClick={()=>simulate({action:'simulate',intent:'revoke'})}>Simulate refund & removal →</button>
      </>}
    </div>}
  </div>;
}

function PaymentCheck({id,inspect}){
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  async function check(){
    setBusy(true);setMessage('');
    try{setMessage(await inspect(id));}
    catch{setMessage('Unable to check Razorpay. Please try again.');}
    finally{setBusy(false);}
  }
  return <div className={c.log}>
    <button type="button" disabled={busy} onClick={check}>{busy?'Checking…':'Check Razorpay record'}</button>
    <a href={'https://dashboard.razorpay.com/app/payments/'+encodeURIComponent(id)} target="_blank" rel="noopener noreferrer">Open payment ↗</a>
    {message&&<p role="status">{message} No changes made.</p>}
  </div>;
}

function OrderActions({o,now,save,busy,preview,onInspect}){

  const [name,setName]=useState('');
  const [email,setEmail]=useState(o.email||'');
  const [checked,confirm]=useState(false);
  const [time,setTime]=useState('');
  const earliest=o.manual?o.paidAt:o.verified;
  const start=fromTime(time);
  const validTime=Number.isSafeInteger(start)&&start<=now&&start>=earliest-60000&&(o.plan!=='trial'||start+10*DAY>now);
  const pending=['verify','username','ready'].includes(o.stage);
  const trial=o.stage==='active'&&o.plan==='trial';
  const check=label=><label className={c.check}><input type="checkbox" checked={checked} onChange={e=>confirm(e.target.checked)}/>{label}</label>;
  const button=(text,action,disabled=false,extra={})=><button className={c.primary} disabled={busy||disabled} onClick={()=>save({action,confirmed:checked,...extra})}>{text}</button>;
  const field=<input placeholder="Exact TradingView username" aria-label="TradingView username" value={name} onChange={e=>setName(e.target.value.trim())}/>;
  return <div className={c.actions}>
    <TradingViewPanel {...{o,start,time,validTime,now,busy}} simulate={preview?save:null}/>
    {onInspect&&o.plan==='trial'&&<PaymentCheck id={o.id} inspect={onInspect}/>}
    {o.reason&&<p>{o.reason}</p>}
    {o.stage==='review'&&o.reviewable&&<>
      <label>Verified purchase email<input type="email" value={email} disabled={!!o.email} onChange={e=>setEmail(e.target.value.trim())}/></label>
      {o.plan==='trial'&&!o.username&&<label>TradingView username from Razorpay (if supplied){field}</label>}
      <p>Verification queues a receipt. If the username is missing, the receipt will ask the buyer for it.</p>
      {check('I matched the payment ID, checkout page, buyer and amount in Razorpay and ruled out refunds or prior fulfilment.')}
      {button('Verify purchase','verifyPayment',!checked||!validAddress(email)||!!(name&&!validName(name)),{email,verifiedUsername:name})}
    </>}
    {o.stage==='username'&&<><p>Waiting for the buyer’s TradingView username.</p>{field}{button('Save username','correct',!validName(name),{username:name})}</>}
    {pending&&o.username&&<>
      {o.stage==='ready'?<>
        <p>Confirm the username you granted access to.</p>
        {field}
        <label>Actual grant time · IST {busy?null:<button type="button" onClick={()=>setTime(inputTime(now))}>Use current time</button>}<input type="datetime-local" value={time} min={inputTime(earliest)} max={inputTime(now)} onChange={e=>setTime(e.target.value)}/></label>
        {check('I granted Gold Pulse access and verified the access period.')}
        {o.periodEnd&&o.periodEnd<=now?<p>The recorded billing period ended. Check for a renewal before activating.</p>:null}
        {time&&!validTime&&<p>Check the grant time. It must be within the purchase period and the trial must still be active.</p>}
        {validTime&&<GuidePreview preview={preview} kind="active" order={{...o,started:start,ends:o.plan==='trial'?start+10*DAY:null}}/>}
        {button('Send access granted + setup guide','activate',!checked||name!==o.username||!validTime||!!(o.periodEnd&&o.periodEnd<=now),{username:name,at:start})}
        <small>Records activation and queues the email to {o.email}.</small>
      </>:<>
        {check('I verified this username on TradingView against the buyer’s details.')}
        {button('Verify username','verify',!checked,{username:o.username})}
      </>}
      <details><summary>Correct username</summary>{field}{button('Save correction','correct',!validName(name)||name===o.username,{username:name})}</details>
    </>}
    {o.stage==='active'&&(!o.ends||now<o.ends)&&<>
      <GuidePreview order={o} kind="guide" preview={preview}/>
      {canSendGuide(o,now)?<>
        {check('I verified this buyer still has access on TradingView.')}
        {button('Resend setup guide','guide',!checked)}
      </>:<small>Check delivery history. Resending is available 15 minutes after acceptance, once any delivery issues are resolved.</small>}
    </>}
    {o.stage==='active'&&o.setup==='help'&&<><p>Setup help · {details[o.issue]||'Check access'}</p>
      {(!o.ends||now<o.ends)&&button('Buyer confirmed it works','working')}</>}
    {trial&&<>
      {o.ends<=now&&<>
        {check('I verified trial access ended in TradingView and found no replacement subscription.')}
        {button('Confirm expiry + send email','expire',!checked)}
      </>}
      <details><summary>Extend trial after a verified change</summary>
        <label>New end · IST<input type="datetime-local" min={inputTime(Math.max(o.ends,now))} value={time} onChange={e=>setTime(e.target.value)}/></label>
        {button('Confirm updated end','extend',!time||fromTime(time)<=Math.max(o.ends,now),{at:fromTime(time),confirmed:true})}
      </details>
    </>}
    {o.plan==='trial'&&(pending||trial)&&<details><summary>Replacement subscription</summary>
      {button('I verified a paid replacement','converted',false,{confirmed:true})}</details>}
    {['review','active','verify','username','ready'].includes(o.stage)&&<details><summary>Pause for manual review</summary>
      <p>Stops automatic mail for this order. Support must reconcile it manually.</p>{button('Place on hold','hold')}</details>}
  </div>;
}

function MailLibrary({sample,kind,setKind,preview}){
  const [mobile,narrow]=useState(false);
  const [plain,plainText]=useState(false);
  const message=serviceMail(sample,kind,'preview');
  const html=disabledHTML(message,preview);
  return <div className={c.gallery}>
    <div className={c.paper}><h2>Service emails</h2>
      {Object.keys(labels).map((k,i)=><button key={k} aria-pressed={kind===k} onClick={()=>setKind(k)}><span>{String(i+1).padStart(2,'0')}</span> {labels[k]}</button>)}
    </div>
    <div className={c.paper}>
      <div className={c.flex}><b>{message.subject}</b><div className={c.tabs}><button aria-pressed={mobile} onClick={()=>narrow(!mobile)}>Phone</button><button aria-pressed={plain} onClick={()=>plainText(!plain)}>Text</button></div></div>
      <p>Sample {plans[sample.plan].toLowerCase()} · Links disabled</p>
      {plain?<pre>{message.text}</pre>:<iframe key={kind} className={mobile?c.mobile:''} title={subjects[kind]} sandbox="" srcDoc={html}/>}
    </div>
  </div>;
}

export default function OrderConsole({initial,initialTime,onSave,onAdd,onInspect,mailReady=false,preview=false,simulateAccess}){
  const [rows,setRows]=useState(initial);
  const [now,tick]=useState(initialTime);
  const [selected,select]=useState(initial[0]?.doc.id);
  const [group,filter]=useState(0),[query,search]=useState('');
  const [tab,show]=useState(0),[kind,setKind]=useState('active');
  const [busy,lock]=useState(false),[note,tell]=useState('');
  useEffect(()=>{if(!preview){const timer=setInterval(()=>tick(Date.now()),30000);return ()=>clearInterval(timer);}},[preview]);
  const visible=rows.filter(({doc:d})=>inGroup(d,group,now)&&[d.email,d.username,d.id,d.plan,task(d,now)].join(' ').toLowerCase().includes(query.toLowerCase()));
  const row=visible.find(r=>r.doc.id===selected)||visible[0];
  const o=row?.doc;
  const pick=id=>{select(id);tell('');};
  const [revision,refresh]=useState(0);
  const reset=()=>{refresh(n=>n+1);setRows(initial);tick(initialTime);filter(0);search('');pick(initial[0].doc.id);show(0);setKind('active');};
  function advance(days){
    if(!preview)return;
    tell('');
    const future=now+days*DAY;
    setRows(old=>old.map(row=>{
      const doc=structuredClone(row.doc);
      for(const m of doc.mail){
        if(m.state!=='queued'||m.due>future)continue;
        const at=Math.max(now,m.due);
        const needsActivation=m.kind==='check'&&!doc.mail.some(p=>p.kind==='active'&&p.state==='accepted');
        if(!relevant(doc,m,at)||needsActivation){m.state='skipped';m.reason='Check eligibility';}
        else{m.state='accepted';m.submitted=at;}
      }
      return {...row,doc};
    }));
    tick(future);
  }
  async function add(input){
    if(busy)return;
    lock(true);
    try{
      if(rows.some(r=>r.doc.id===input.id||input.subscription&&r.doc.subscription===input.subscription))throw Error();
      const record=preview?{doc:manualOrder(input,now),version:1}:await onAdd(input);
      setRows(old=>[record,...old]);filter(0);search('');pick(record.doc.id);show(0);
      tell('Purchase recorded. No email sent.');
    }catch{tell('Check the details and search for an existing payment or subscription.');}
    finally{lock(false);}
  }
  async function save(input){
    if(busy||!row)return;
    lock(true);tell('');
    try{
      if(preview&&simulateAccess&&input.action==='simulate'){
        const result=await simulateAccess(o,input.intent,now);
        if(!result.doc){tell(result.reason||'Simulation unavailable.');return;}
        setRows(old=>old.map(r=>r.doc.id===o.id?{doc:result.doc,version:r.version+1}:r));
        filter(0);search('');select(o.id);
        tell(result.message);
        return;
      }
      const next=preview?{doc:transition(o,input,tab===2?'Buyer':'RedWick admin',now),version:row.version+1}:
        await onSave(o.id,{...input,version:row.version});
      setRows(old=>old.map(r=>r.doc.id===o.id?next:r));
      filter(0);search('');select(o.id);tell(preview?'Saved in this preview only.':['activate','guide','expire','verifyPayment'].includes(input.action)&&next.doc.mail.some(m=>m.state==='queued')?
        mailReady?'Email queued. Refresh for delivery status.':'Queued while email delivery is paused.':'Order updated.');
    }catch{tell('Could not save. Check the details and reload the order.');}finally{lock(false);}
  }
  const start=o?.started||now;
  const sample={id:'pay_demo072188',plan:o?.plan||'trial',username:'ChartRiver',amount:o?.amount||9900,
    paidAt:start-2*HOUR,started:start,ends:o?.ends||start+10*DAY,mail:[{kind:'paid',state:'accepted'}]};
  if(kind==='subscription'&&sample.plan==='trial'){sample.plan='monthly';sample.amount=299900;sample.nextCharge=start+31*DAY;}
  if(['paid','ending','ended'].includes(kind)){sample.plan='trial';sample.amount=9900;}
  return <div className={c.shell}>
    <header className={c.flex}><div className={c.brand}><img alt="" src="/redwick/logo.png" width="44" height="44"/><div>RedWick <span>/ GOLD PULSE</span><small>Customer operations</small></div></div>
      {!preview&&<small>{mailReady?'Service email enabled':'Email paused · New messages stay queued'}</small>}
      {preview&&<div className={c.tools}><b>Local demo · No sends</b><button onClick={()=>advance(1)}>+1 day</button><button onClick={()=>advance(7)}>+7 days</button><button onClick={reset}>Reset</button></div>}
    </header>
    <div className={c.flex}><h1>{['Indicator access','Email previews','Customer view','Add purchase'][tab]}</h1><small>{when(now)}</small></div>
    <div className={c.tabs}>{['Orders','Emails','Customer page','+ Add purchase'].map((label,i)=>!preview&&i===2?null:<button key={label} aria-pressed={tab===i} disabled={i===2&&!o} onClick={()=>{show(i);tell('');}}>{label}</button>)}</div>
    {tab===3?<AddPurchase {...{now,add,busy,note}}/>:tab===1?<MailLibrary {...{sample,kind,setKind,preview}}/>:tab===2&&o?<div className={c.demo}>
      <select aria-label="Sample order" value={o.id} onChange={e=>pick(e.target.value)}>{visible.map(({doc:d})=><option key={d.id} value={d.id}>{d.email||d.id} · {task(d,now)}</option>)}</select>
      <SetupCard key={o.id+row.version} order={{...o,pastDue:o.ends&&o.ends<=now}} submit={save} busy={busy} preview/>
    </div>:<>
      <div className={c.stats}>{groups.map((label,i)=><button key={label} aria-pressed={group===i} onClick={()=>{filter(i);tell('');}}>{label}<strong>{rows.filter(r=>inGroup(r.doc,i,now)).length}</strong></button>)}</div>
      <div className={c.grid}>
        <div className={c.list}>
          <input type="search" value={query} onChange={e=>search(e.target.value)} aria-label="Search orders" placeholder="Find a buyer, username or payment"/>
          <div className={c.rows}>{!visible.length&&<p>{rows.length?'No matching orders.':'No purchases yet. Add a verified purchase above to send an access guide.'}</p>}
          {visible.map(({doc:d})=><button key={d.id} aria-pressed={o?.id===d.id} onClick={()=>pick(d.id)}>
            <div><b>{d.email||d.id}</b><small>{plans[d.plan]} · {d.username||'No username'}</small></div>
            <span className={tone(d,now)}>{task(d,now)}</span>
          </button>)}</div>
        </div>
        {o&&<section className={c.paper}>
          <div className={c.flex}><h2>{o.username||'Username pending'}</h2><span className={tone(o,now)}>{task(o,now)}</span></div>
          <p>{o.email||'Buyer unverified'} · {o.id}</p>
          <div className={c.data}>{[['Purchase',plans[o.plan]+' · '+money(o.amount)],['Payment recorded',when(o.paidAt)],
            o.started?['Activated',when(o.started)]:['Activation target',when(o.due)],
            o.ends?['Trial end',when(o.ends)]:['Assigned to','RedWick admin']].map(([key,value])=><div key={key}><small>{key}</small><b>{value}</b></div>)}</div>
          {o.started&&<p>Setup · {o.setup} &nbsp; / &nbsp; Owner · RedWick admin</p>}
          <div role="status">{note}</div>
          <OrderActions key={o.id+':'+row.version+':'+revision} {...{o,now,save,busy,preview,onInspect}}/>
          <h3>Message history</h3>
          {!o.mail.length&&<p>{o.stage==='review'?'Customer email paused until payment verification.':'No email queued.'}</p>}
          {o.mail.map(m=><div className={c.log} key={m.seq}>
            <button onClick={()=>{setKind(m.kind);show(1);}}>{labels[m.kind]} ↗</button>
            <small>{['held','converted'].includes(o.stage)&&m.state==='queued'?'Paused':preview&&m.state==='accepted'?'Simulated':m.state} · {when(m.submitted||m.retryAt||m.due)} {m.reason}</small>
            {['failed','uncertain','suppressed'].includes(m.state)&&<details><summary>Delivery review</summary>
              <p>Check the provider log and resolve with the buyer through a verified channel. This does not resend or remove a suppression.</p>
              <button onClick={()=>save({action:'reconcile',seq:m.seq,confirmed:true})}>I resolved this manually</button></details>}
          </div>)}
          <details><summary>Order history</summary>{o.history.slice().reverse().map((h,i)=><p key={i}>{h.action} · {h.actor} · {when(h.at)}</p>)}</details>
        </section>}
      </div>
    </>}
  </div>;
}
