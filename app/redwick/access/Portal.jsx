'use client';
import {useState,useRef,useEffect} from 'react';
import {plans,dateIST,validName} from '../../../lib/redwick/access.mjs';
import s from './access.module.css';

export function SetupCard({order:o,submit,busy,error,preview=false}){
  const [name,setName]=useState('');
  const [issue,setIssue]=useState('missing');
  const pending=['verify','ready','username'].includes(o?.stage);
  const active=o?.stage==='active'&&!o.pastDue;
  const title=error?'Please reopen your email link':!o?'Checking access…':pending?
    (o.username?'Check your username':'Add your TradingView username'):
    active?(o.setup==='working'?'You’re all set':o.setup==='help'?'Help requested':'Gold Pulse is ready'):
    o.stage==='expired'?'Your trial has ended':'Check with support';
  return <section className={s.card}>
    <div className={s.logo}><img src="/redwick/logo.png" alt="" width="42" height="42"/>RedWick <span>by PropLogAI</span></div>
    <div className={s.body}>
      <strong>GOLD PULSE {o?' · '+plans[o.plan].toUpperCase():''}</strong>
      <h1>{title}</h1>
      {error?<p>This link may have expired or your order changed. If the problem continues, contact us from your purchase email.</p>:o&&<>
        {o.username&&<p className={s.line}>TradingView <b>{o.username}</b></p>}
        {pending&&<>
          <p>{o.username?'If this is correct, you’re done for now. We’ll email you when access is ready.':'Enter the username on your TradingView profile. We’ll check it before activating access.'}</p>
          <form onSubmit={e=>{e.preventDefault();submit({action:'correct',username:name});}}>
            <label>{o.username?'Correct your username':'TradingView username'}<input required maxLength={64} value={name} onChange={e=>setName(e.target.value.trim())} placeholder="Your exact username" autoComplete="off"/></label>
            <button disabled={busy||!validName(name)||name===o.username}>Save username</button>
          </form>
        </>}
        {active&&<>
          {o.ends&&<p className={s.line}>Trial ends <b>{dateIST(o.ends)}</b></p>}
          {o.setup==='help'?<p>We’ve recorded your request. Our team will check your access and reply by email.</p>:o.setup==='working'?<p>Thanks for confirming you can see Gold Pulse on your chart.</p>:<>
            <ol><li>Sign in to the TradingView account above.</li><li>Open an XAUUSD chart and choose <b>Indicators</b>.</li><li>Open <b>Invite-only scripts</b> and add Gold Pulse.</li></ol>
          </>}
          {o.setup!=='working'&&<button disabled={busy} onClick={()=>submit({action:'working'})}>It’s working</button>}
          {o.setup!=='help'&&<details><summary>I need help</summary>
            <label>Where did you get stuck?<select value={issue} onChange={e=>setIssue(e.target.value)}><option value="missing">Gold Pulse is missing</option><option value="chart">I can’t add it to my chart</option><option value="other">Something else</option></select></label>
            <button disabled={busy} onClick={()=>submit({action:'help',issue})}>Send help request</button>
          </details>}
        </>}
        {!pending&&!active&&<p>{o.stage==='expired'?'Your trial won’t renew automatically.':'Please contact us to confirm your current access.'}</p>}
      </>}
      <small>Never share passwords, one-time codes or payment card details.</small>
      <a href={preview?undefined:'mailto:support@proplogai.com'}>support@proplogai.com</a>
    </div>
  </section>;
}

export default function Portal(){
  const token=useRef('');
  const [order,setOrder]=useState(null);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState(false);
  async function submit(input){
    setBusy(true);
    try{
      const response=await fetch('/api/redwick/access',{method:'POST',cache:'no-store',
        headers:{'Content-Type':'application/json'},body:JSON.stringify({...input,token:token.current,version:order?.version})});
      if(!response.ok)throw Error();
      setOrder(await response.json());
    }catch{setError(true);}finally{setBusy(false);}
  }
  useEffect(()=>{
    if(token.current)return;
    token.current=window.location.hash.slice(1);
    history.replaceState(history.state,'',window.location.pathname);
    submit({action:'read'});
  },[]);
  return <main className={s.back}><SetupCard key={order?.version} {...{order,submit,busy,error}}/></main>;
}
