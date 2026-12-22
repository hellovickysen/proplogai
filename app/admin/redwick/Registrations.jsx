'use client';

import { useState } from 'react';
import { findRegistrations } from './actions';

const views = {
  active:'All active', updates:'RedWick updates opt-ins', pending:'Welcome pending', welcome:'Welcome accepted',
  launch:'Launch accepted', errors:'Send errors', inactive:'Opted out or blocked'
};
const button = 'rounded-lg border border-white/20 px-3 py-2 text-sm hover:border-amber-200 disabled:opacity-40';
const date = new Intl.DateTimeFormat('en-IN',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Kolkata'});

function Status({value}) {
  const color = value==='Delivered' ? 'text-emerald-300' :
    ['Accepted','Pending','—'].includes(value) ? 'text-white/70' : 'text-amber-200';
  return <td className={'p-3 '+color}>{value}</td>;
}

export default function Registrations({initial,totals}) {
  const [result,setResult] = useState(initial);
  const [term,setTerm] = useState('');
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState(initial.error);
  const {rows=[],page=1,pages=0,key='active',search='',count=0} = result;

  async function load(filter,email='',number=1) {
    setBusy(true);
    try {
      const next = await findRegistrations(filter,email,number);
      setError(next.error);
      if (!next.error) {
        setTerm(next.search);
        setResult(next);
      }
    } catch { setError('Could not load registrations. Try again.'); }
    finally { setBusy(false); }
  }

  return <div className="space-y-4" aria-busy={busy}>
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
      {Object.entries(views).map(([id,label])=>
        <button key={id} className={'rounded-xl border p-4 text-left hover:border-amber-200 disabled:opacity-60 '+
          (id===key?'border-amber-300 bg-amber-200/10 text-amber-200':'border-white/10 bg-white/5')}
          disabled={busy} aria-pressed={id===key} onClick={()=>load(id)}>
          <span className="block text-sm">{label}</span>
          <strong className="text-2xl tabular-nums">{totals[id] ?? '—'}</strong>
        </button>)}
    </div>
    <form className="flex flex-wrap items-center gap-2" onSubmit={e=>{e.preventDefault();load(key,term);}}>
      <input className="min-w-0 flex-1 rounded-lg border border-white/20 bg-black/20 px-3 py-2 text-sm"
        aria-label="Search email in this segment" type="search" placeholder="Search email in this segment"
        value={term} onChange={e=>setTerm(e.target.value)} maxLength={254} disabled={busy}/>
      <button className={button} disabled={busy}>Search</button>
      {search && <button type="button" className={button} disabled={busy} onClick={()=>load(key)}>Clear</button>}
    </form>
    {error ? <p role="alert">{error}</p> : <>
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <p role="status">{views[key]} · {count} {count===1?'registration':'registrations'}</p>
        {(pages>1 || page>1) && <div className="flex items-center gap-3">
          <button className={button} disabled={busy || page===1} onClick={()=>load(key,search,page-1)}>Previous</button>
          Page {page} of {pages}
          <button className={button} disabled={busy || page>=pages} onClick={()=>load(key,search,page+1)}>Next</button>
        </div>}
      </div>
      <div className="overflow-x-auto"><table className="w-full whitespace-nowrap text-left text-sm">
        <thead><tr>{['Email','Joined (IST)','Source / campaign','Email consent','Welcome','Launch','Last error'].map(k=><th className="p-3" key={k}>{k}</th>)}</tr></thead>
        <tbody>{rows.map(row=><tr className="border-t border-white/10" key={row.email}>
          <td className="p-3">{row.email}</td><td className="p-3">{date.format(new Date(row.joined))}</td>
          <td className="p-3"><div>{row.source}</div><div className="text-xs text-white/60">{[row.medium,row.campaign].filter(Boolean).join(" · ") || "—"}</div></td><td className="p-3">{row.scope==='updates_v1'?'Launch + RedWick updates':'Launch only'}</td><Status value={row.welcome}/><Status value={row.launch}/><td className="p-3">{row.issue || '—'}</td>
        </tr>)}</tbody>
      </table></div>
      {!rows.length && <p className="py-5 text-center text-sm text-white/65">{search?'No matching email in this segment.':'No registrations in this segment yet.'}</p>}
    </>}
  </div>;
}
