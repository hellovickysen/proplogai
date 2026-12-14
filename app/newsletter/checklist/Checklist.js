'use client';
import {useState} from 'react';

const sections=[
  ['Reconstruct the plan',[
    'I recorded the date, instrument and setup.',
    'I wrote the exact condition I was waiting for.',
    'I noted my planned risk and what would invalidate the idea.'
  ]],
  ['Replay the decision',[
    'I compared the actual entry and exit with my plan.',
    'I marked the first moment I followed or broke a rule.',
    'I named the feeling I noticed just before that decision.'
  ]],
  ['Review the outcome',[
    'I graded my decision before looking at the profit or loss.',
    'I uncovered the result and checked whether my grade changed.',
    'I chose one action I can check in my next journal entry.'
  ]]
];
export default function Checklist(){
  const [checked,setChecked]=useState([]);
  const [note,setNote]=useState('');
  return <>
    <article className="rounded-2xl bg-[#f5f4ed] p-5 text-[#182334] sm:p-9 print:rounded-none print:border print:border-slate-300 print:bg-white print:p-5">
      <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#614394]">One trade · Two minutes</p>
      <h1 className="mt-2 font-display text-3xl font-bold tracking-tight print:text-2xl">Trading journal checklist</h1>
      <p className="mt-2 text-sm leading-6">Choose a closed trade. Hide its result until the last section. Check off each step as you go.</p>
      <div className="mt-4 flex items-center gap-4 print:hidden">
        <progress aria-label="Review progress" className="h-2 min-w-0 flex-1 accent-[#157366]" value={checked.length} max={9}/>
        <span aria-live="polite" className="text-sm font-semibold tabular-nums">{checked.length} of 9 complete</span>
      </div>
      {sections.map(([title,items],i)=><fieldset key={title} className="mt-6 min-w-0 border-t border-[#ced2ce] print:mt-4">
        <legend className="mb-2 pr-3 font-semibold"><span className="mr-2 font-mono text-sm text-[#614394]">0{i+1}</span>{title}</legend>
        {items.map(text=><label key={text} className="flex cursor-pointer items-start gap-3 py-1.5 text-sm leading-5 print:py-1">
          <input type="checkbox" className="mt-0.5 h-4 w-4 shrink-0 accent-[#157366] print:hidden" checked={checked.includes(text)}
            onChange={e=>setChecked(e.target.checked?[...checked,text]:checked.filter(v=>v!==text))}/>
          <span aria-hidden="true" className="hidden h-4 w-4 border border-black text-center leading-none print:block">{checked.includes(text)?'✓':''}</span>
          {text}
        </label>)}
      </fieldset>)}
      <label htmlFor="next-action" className="mt-6 block font-semibold print:mt-3">Next time, when I notice… I will…</label>
      <textarea id="next-action" className="mt-2 w-full rounded-lg border border-slate-400 bg-white p-3 text-base print:hidden" rows={3} maxLength={240} autoComplete="off"
        placeholder="When I notice myself rushing, I’ll reread my entry rule." value={note} onChange={e=>setNote(e.target.value)}/>
      <p className="mt-2 hidden min-h-16 whitespace-pre-wrap break-words border-b border-slate-500 text-sm print:block">{note}</p>
    </article>
    <div className="mt-5 flex flex-wrap items-center gap-3 print:hidden">
      <button type="button" onClick={()=>window.print()} className="rounded-lg bg-[#91efda] px-5 py-3 font-semibold text-slate-950">Print or save as PDF</button>
      <button type="button" className="rounded-lg border border-white/30 px-4 py-3" onClick={()=>{
        if((note||checked.length)&&window.confirm('Clear your checks and note for a new review?')){setChecked([]);setNote('');}
      }}>Clear review</button>
      <p className="text-sm leading-6 text-slate-300">This page doesn’t save your answers to your account. Print or save a PDF before leaving.</p>
    </div>
  </>;
}
