'use client';
import {refundMessage} from '@/lib/refund-notice.mjs';
import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {marketingAdmin} from '@/app/admin/marketing/actions';
import {topics,segments,destinations,templates,eligible,groups,journeys} from '@/lib/marketing.mjs';

const card='rounded-2xl border border-white/10 bg-white/[.025] p-5';
const control='mt-1 block w-full rounded-lg border border-white/15 bg-[#101522] px-3 py-2 text-sm text-white';
const button='rounded-lg border border-white/20 px-3 py-2 text-sm hover:border-cyan-300 disabled:opacity-40';
const primary='rounded-lg bg-cyan-200 px-4 py-2 text-sm font-semibold text-slate-950 disabled:opacity-40';

function Choice({label,options,value,onChange}) {
  return <label className="block text-sm text-white/70">{label}<select className={control} value={value}
    onChange={e=>onChange(e.target.value)}>{Object.entries(options).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>;
}
function Insights({rows,busy,change}) {
  const [selected,setSelected]=useState('');
  const [issue,setIssue]=useState('');
  const [action,setAction]=useState('');
  const readers=rows.filter(c=>c.newsletter);
  const c=readers.find(r=>r.id===selected);
  const n=c?.newsletter;
  const prior=n?.reports[Number(issue)-1];
  function save(e){
    e.preventDefault();
    const f=new FormData(e.currentTarget);
    const time=key=>f.get(key)?new Date(f.get(key)).toISOString():null;
    change('report-issue',{id:c.id,revision:c.revision,issue:Number(issue),action:action||null,
      delivered:time('delivered'),at:time('at')});
  }
  return <section className={card+' space-y-4'}>
    <h2 className="font-semibold">Weekly Trading Insights</h2>
    <p className="text-sm text-white/70">Issues are due seven days after the welcome or last recorded delivery. Review Kit reports before recording a delivery. Count verified content clicks and replies only. Ignore opens and automated clicks.</p>
    <div className="grid grid-cols-2 gap-2 md:grid-cols-4">{[1,2,3,4].map(i=>
      <div className="rounded-lg bg-white/5 p-3 text-sm" key={i}>Issue {i} due · <strong>{readers.filter(r=>r.newsletter.issue===i).length}</strong></div>)}</div>
    <p className="text-sm text-cyan-200">{[...new Set(readers.map(r=>r.newsletter.label))].map(label=>
      label+' · '+readers.filter(r=>r.newsletter.label===label).length).join('   /   ')||'No newsletter records available.'}</p>
    <Choice label="Reader" value={selected} onChange={v=>{setSelected(v);setIssue('');setAction('');}}
      options={{'':'Select a reader',...Object.fromEntries(readers.map(r=>[r.id,r.email+' · '+r.newsletter.label+(r.newsletter.issue?' · Issue '+r.newsletter.issue+' due':'')]))}}/>
    {n?.tags.length>0 && <form onSubmit={save} className="space-y-3 text-sm">
      {n.reports.map(r=><p key={r.issue}>Issue {r.issue} · {new Date(r.delivered).toLocaleString()} · {r.action||'Delivered'}</p>)}
      <Choice label="Reviewed issue" value={issue} onChange={v=>{setIssue(v);setAction('');}}
        options={{'':'Select an issue',...Object.fromEntries([1,2,3,4].filter(i=>n.issue===i||n.reports[i-1]&&n.reports[i-1].action!=='reply').map(i=>[i,'Issue '+i]))}}/>
      {issue && <div key={issue} className="space-y-3">
        {!prior && <label>Delivered in local time<input className={control} type="datetime-local" step="1" name="delivered" required/></label>}
        <Choice label="Reviewed response" value={action} onChange={setAction} options={{'':prior?'Choose a response':'Delivery only',...(prior?.action?{}:{content_click:'Content click'}),reply:'Reply'}}/>
        {action && <label>Response in local time<input className={control} type="datetime-local" step="1" name="at" required/></label>}
        <button className={primary} disabled={busy||Boolean(prior&&!action)}>Save reviewed report</button>
      </div>}
    </form>}
  </section>;
}
function Preview({draft}) {
  return <article className="break-words rounded-xl bg-[#101522] p-6 text-sm leading-6 text-slate-200">
    <strong className="text-teal-300">PropLogAI</strong>
    <h3 className="my-4 text-xl font-semibold">{draft.subject || 'Your subject'}</h3>
    <p className="whitespace-pre-wrap">{draft.body || 'Your message will appear here.'}</p>
    <p className="my-5 text-teal-300 underline">{destinations[draft.target]}</p>
    <p className="border-t border-white/10 pt-4 text-xs text-slate-400">{topics[draft.topic]} · Unsubscribe from marketing</p>
  </article>;
}
const empty = {subject:'',body:'',topic:'insights',segment:'all',target:'/dashboard'};
export default function MarketingPanel({data}) {
  const {rows,jobs,used,enabled,signup}=data;
  const router=useRouter();
  const [tab,setTab]=useState('Campaigns');
  const [draft,setDraft]=useState(empty);
  const [search,setSearch]=useState('');
  const [filter,setFilter]=useState('all');
  const [topic,setTopic]=useState('');
  const [open,setOpen]=useState('');
  const [due,setDue]=useState('');
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState('');
  const active=rows.filter(c=>groups(c).length);
  const filtered=rows.filter(c=>c.email.includes(search.trim().toLowerCase()) &&
    (filter==='off' ? !groups(c).length : groups(c).includes(filter)) && (!topic || c.topics.includes(topic)));
  function navigate(t) { setTab(t);setNotice('');setOpen(''); }
  async function change(action,input) {
    setBusy(true);setNotice('');
    try {
      const result=await marketingAdmin(action,input);
      if (result.error) return setNotice(result.error);
      if (action==='sync-kit') {
        const {added,tagged,removed,optedOut,skipped}=result.stats;
        setNotice('Kit sync complete. Added '+added+' contacts, applied '+tagged+' tags, removed '+removed+
          ' tags, processed '+optedOut+' opt-outs and skipped '+skipped+' unavailable addresses.');
        router.refresh();
        return;
      }
      if (action==='test') {setNotice('Confirmation submitted. Check the test inbox.');return;}
      if (action==='refund') {setNotice('Refund notice queued. No payment was changed.');router.refresh();return;}
      if (action==='report-issue') {setNotice('Report saved. Kit tags update on the next sync.');router.refresh();return;}
      navigate('Campaigns');setNotice(action==='draft'?'Draft saved. No emails sent.':'Campaign updated.');
      setDraft(empty);router.refresh();
    } catch { setNotice('Update failed. Refresh before retrying.'); }
    finally { setBusy(false); }
  }
  async function matchCsv(file) {
    if (!file || file.size>1000000) return setNotice('Choose a CSV under 1 MB.');
    const {default:Papa}=await import('papaparse');
    const parsed=Papa.parse(await file.text(),{header:true,skipEmptyLines:true,transformHeader:h=>h.trim().toLowerCase()});
    if (parsed.errors.length || !parsed.meta.fields?.includes('email')) return setNotice('Choose a valid CSV with an Email column.');
    const addresses=new Set(parsed.data.map(r=>r.email?.trim().toLowerCase()).filter(Boolean));
    const selection=active.filter(c=>addresses.has(c.email)).map(c=>c.id);
    if (!selection.length || selection.length>1000) return setNotice('No valid selection. Match 1–1,000 confirmed subscribers.');
    setDraft({...empty,selection});navigate('Compose');
    setNotice(selection.length+' confirmed contacts matched. '+(addresses.size-selection.length)+' excluded. Topic and segment filters still apply.');
  }
  function exportCsv() {
    const quote=value=>'"'+String(value).replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"';
    const records=filtered.map(c=>[c.email,c.topics.join('|'),groups(c).join('|'),c.source,c.changed_at].map(quote).join(','));
    const link=document.createElement('a');
    link.href=URL.createObjectURL(new Blob([['Email,Topics,Segments,Source,Changed',...records].join('\r\n')],{type:'text/csv'}));
    link.download='proplogai-subscribers.csv';link.click();URL.revokeObjectURL(link.href);
  }
  return <div className="space-y-5">
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{[
      ['Subscribed',active.length],['Opted out or blocked',rows.length-active.length],
      ['Scheduled',jobs.filter(j=>j.state==='scheduled').length],['Monthly contacts reserved',used+' / 1,000']
    ].map(([label,n])=><div className={card} key={label}><p className="text-xs text-white/60">{label}</p><p className="mt-2 text-2xl font-semibold tabular-nums">{n}</p></div>)}</div>
    <div className="flex flex-wrap items-center gap-2">{['Campaigns','Subscribers','Segments','Insights','Journeys','Compose'].map(t=>
      <button key={t} className={tab===t?primary:button} onClick={()=>navigate(t)}>{t}</button>)}
      <span className="ml-auto text-xs text-white/60">Signup {signup?'on':'off'} · {enabled?'Dispatch configured':'Drafts only'}</span></div>
    {tab==='Insights' && <Insights key={JSON.stringify(rows.map(r=>r.newsletter?.reports))} rows={rows} change={change} busy={busy}/>}
    {data.health && <details className={card}>
      <summary className="cursor-pointer font-semibold">Service email delivery · {data.health.deliveries} delivered in 24 hours</summary>
      <p className="mt-3 text-sm text-white/75">App reservations · {data.health.attempts_day} / 95 in 24 hours · {data.health.attempts_month} / 2,900 in 31 days</p>
      <p className="mt-2 text-sm text-white/75">Queue · {data.health.pending} pending · {data.health.failed_jobs} failed · {data.health.unresolved} unresolved submissions in 24 hours</p>
      <p className="mt-2 text-sm text-white/75">Personal weekly reviews · {data.health.weekly_readers} opted in</p>
    </details>}
    {data.refunds==null ? <p role="status">Refund review unavailable.</p> : data.refunds.length>0 && <details className={card}>
      <summary className="cursor-pointer font-semibold">Refund notices · {data.refunds.filter(r=>!r.notice_state).length} awaiting review</summary>
      <p className="mt-2 text-sm text-white/70">Check Razorpay for an existing notification before sending. This action only emails the verified owner of the original receipt.</p>
      {data.refunds.map(r=><article key={r.refund_id} className="mt-4 border-t border-white/10 pt-3 text-sm">
        <strong className="break-all">{r.refund_id} · {r.payment_id}</strong>
        <p className="my-2">{refundMessage(r).text}</p>
        {r.notice_state ? <p>Notice status · {r.notice_state}</p> : !r.receipt_owner ? <p>No matching receipt. Sending blocked.</p> :
          <button type="button" className={button} disabled={busy} onClick={()=>{
            if (window.confirm('Email the verified receipt owner about '+r.refund_id+'? This cannot be recalled.'))
              change('refund',{id:r.refund_id,owner:r.receipt_owner});
          }}>Approve refund email</button>}
      </article>)}
    </details>}
    {data.pilot && <div className={card+' flex flex-wrap items-center justify-between gap-3'}>
      <div><strong>Private signup test</strong><p className="break-all text-sm text-white/65">Send a confirmation only to {data.pilot}</p></div>
      <button type="button" disabled={busy} className={button} onClick={()=>change('test',{})}>Send confirmation test</button>
    </div>}
    <p role="status" className="text-sm text-cyan-200">{notice}</p>
    {tab==='Journeys' && <div className="grid gap-4 sm:grid-cols-2">{journeys.map(([name,segment,topic,subject,body,target])=>
      <article className={card} key={segment}><h2 className="font-semibold">{name}</h2>
        <p className="my-3 text-sm text-white/70">{segments[segment]} · {eligible(rows,{segment,topic,target}).length} eligible</p>
        <p className="mb-4 text-sm">{body}</p>
        <button className={button} onClick={()=>{setDraft({segment,topic,subject,body,target});navigate('Compose');}}>Prepare campaign</button>
      </article>)}</div>}
    {tab==='Segments' && <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      <a href="/admin/redwick" className={card+' flex items-center justify-between gap-3 border-amber-300/40 hover:border-amber-300'}>
        <span>RedWick waitlist <span aria-hidden="true">↗</span>
          <span className="block text-xs text-white/65">Active · RedWick emails only</span>
        </span>
        <strong className="text-amber-200">{data.redwickCount ?? 'Unavailable'}</strong>
      </a>
      {Object.entries(segments).map(([key,label])=>
      <button key={key} className={card+' flex items-center justify-between text-left hover:border-cyan-300'} onClick={()=>{
        setFilter(key);setTopic('');setSearch('');navigate('Subscribers');
      }}>{label}<strong className="text-cyan-200">{active.filter(c=>groups(c).includes(key)).length}</strong></button>)}</div>}
    {tab==='Subscribers' && <div className={card}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div><strong>Kit newsletter sync</strong>
          <p className="text-sm text-white/70">{data.kit
            ? 'Sync before sending in Kit. Choose the matching PropLogAI topic tag for each broadcast.'
            : 'Kit sync is off. Add KIT_API_KEY to the production environment to connect.'}</p>
        </div>
        <button type="button" className={button} disabled={!data.kit||busy} onClick={()=>{
          if (window.confirm('Sync opted-in email addresses and topic tags with Kit and apply opt-outs in both systems? This sends no broadcast.'))
            change('sync-kit',{});
        }}>Sync with Kit</button>
      </div>
      <div className="grid gap-3 md:grid-cols-3"><label className="text-sm text-white/70">Search email<input className={control} type="search" value={search} onChange={e=>setSearch(e.target.value)}/></label>
        <Choice label="Segment" options={{...segments,off:'Opted out or blocked'}} value={filter} onChange={setFilter}/>
        <Choice label="Topic" options={{'':'Any topic',...topics}} value={topic} onChange={setTopic}/></div>
      <div className="my-4 flex items-center justify-between"><span>{filtered.length} contacts</span>
        <button className={button} disabled={!filtered.length} onClick={exportCsv}>Export filtered CSV</button></div>
      <label className="mb-4 block text-sm text-white/70">Import a CSV audience · matches existing opt-ins only
        <input type="file" accept=".csv" className="mt-2 block max-w-full" onChange={e=>{matchCsv(e.target.files?.[0]);e.target.value='';}}/></label>
      <div className="max-h-[32rem] overflow-auto"><table className="w-full text-left text-sm">
        <thead><tr>{['Email','Topics','Segments','Source'].map(h=><th key={h} className="p-2">{h}</th>)}</tr></thead>
        <tbody>{filtered.map(c=><tr key={c.id} className="border-t border-white/10">{[c.email,c.topics.map(t=>topics[t]).join(', '),groups(c).map(t=>segments[t]).join(', ')||'Excluded',c.source].map((v,i)=><td key={i} className="p-2">{v}</td>)}</tr>)}</tbody>
      </table></div>
    </div>}
    {tab==='Compose' && <div className="grid gap-5 lg:grid-cols-2">
      <form className={card+' space-y-4'} onSubmit={e=>{e.preventDefault();change('draft',draft);}}>
        <div className="flex flex-wrap gap-2">{templates.map(([topic,subject,body,target])=><button key={topic} type="button" className={button}
          onClick={()=>setDraft({...draft,topic,subject,body,target})}>{topics[topic]}</button>)}</div>
        {draft.selection && <button type="button" className={button} onClick={()=>setDraft({...draft,selection:null})}>Clear CSV filter ({draft.selection.length})</button>}
        <Choice label="Subscription topic" options={topics} value={draft.topic} onChange={topic=>setDraft({...draft,topic})}/>
        <Choice label="Audience" options={segments} value={draft.segment} onChange={segment=>setDraft({...draft,segment})}/>
        <label className="block text-sm">Subject<input required maxLength={120} className={control} value={draft.subject} onChange={e=>setDraft({...draft,subject:e.target.value})}/></label>
        <label className="block text-sm">Message<textarea required maxLength={4000} rows={6} className={control} value={draft.body} onChange={e=>setDraft({...draft,body:e.target.value})}/></label>
        <Choice label="Button" options={destinations} value={draft.target} onChange={target=>setDraft({...draft,target})}/>
        <button disabled={busy} className={primary}>Save draft</button>
      </form>
      <div className="space-y-4"><div className={card}><strong>{eligible(rows,draft).length} eligible</strong> · {rows.length-eligible(rows,draft).length} excluded
        <p className="mt-2 text-sm text-white/60">Consent, segment and plan are checked again before submission.</p></div><Preview draft={draft}/></div>
    </div>}
    {tab==='Campaigns' && <div className="space-y-3">
      {!jobs.length && <div className={card}><h2 className="mb-3 text-lg">No campaigns yet</h2><button className={primary} onClick={()=>navigate('Compose')}>Create a draft</button></div>}
      {jobs.map(j=>{
        const recipients=eligible(rows,j);
        return <article key={j.id} className={card}>
          <div className="flex flex-wrap items-center justify-between gap-3"><div className="min-w-0 break-words"><h2 className="font-semibold">{j.subject}</h2>
            <p className="text-sm text-white/60">{topics[j.topic]} · {segments[j.segment]} · {j.state} {j.error_code} {j.due_at && ' · '+new Date(j.due_at).toISOString().slice(0,16).replace('T',' ')+' UTC'}</p></div>
            <button className={button} onClick={()=>{setOpen(open===j.id?'':j.id);setDue('');}}>Review</button></div>
          {open===j.id && <div className="mt-5 space-y-4"><Preview draft={j}/>
            {j.state==='draft' && <><label className="block text-sm">Schedule in your local time<input type="datetime-local" className={control} value={due} onChange={e=>setDue(e.target.value)}/></label>
              <button className={primary} disabled={busy||!enabled||!due||!recipients.length||recipients.length>1000}
                onClick={()=>change('approve',{id:j.id,due:new Date(due).toISOString(),snapshot:Object.fromEntries(recipients.map(c=>[c.id,c.revision]))})}>Approve and schedule for {recipients.length}</button></>}
            {j.metrics && <p className="text-sm text-cyan-200">{j.metrics.delivered} delivered · {j.metrics.clicked} clicked · {j.metrics.bounced} bounced · {j.metrics.complained} complaints</p>}
            {j.broadcast_id && <p className="text-sm">Resend broadcast {j.broadcast_id} · {j.synced.length} prepared</p>}
            <div className="flex flex-wrap gap-3">
              <button className={button} onClick={()=>{setDraft({...j});navigate('Compose');}}>Copy to new draft</button>
              {['scheduled','paused'].includes(j.state) && <button className={button} disabled={busy} onClick={()=>change(j.state==='paused'?'resume':'pause',{id:j.id})}>{j.state==='paused'?'Resume':'Pause'}</button>}
              {['draft','scheduled','paused'].includes(j.state) && <button className={button} disabled={busy} onClick={()=>change('cancel',{id:j.id})}>Cancel campaign</button>}
            </div>
          </div>}
        </article>;
      })}
    </div>}
  </div>;
}
