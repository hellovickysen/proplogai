'use client';

import { useState } from 'react';
import s from './performance.module.css';

const format=new Intl.NumberFormat('en-US',{minimumFractionDigits:2,maximumFractionDigits:2,signDisplay:'exceptZero'});
const dateFormat=new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});

export default function EquityCurve({points}) {
  const [selected,setSelected]=useState(null);
  const last=points.length-1;
  const index=selected ?? last;
  const start=Date.parse(points[0][0]), end=Date.parse('2026-12-17');
  const x=date=>1000*(Date.parse(date)-start)/(end-start);
  const y=value=>252-230*value/8500;
  const path=points.map(([date,pips],i)=>(i?'L':'M')+x(date).toFixed(2)+' '+y(pips).toFixed(2)).join('');
  const [date,pips]=points[index];
  function inspect(event) {
    const box=event.currentTarget.getBoundingClientRect();
    const target=1000*(event.clientX-box.left)/box.width;
    let closest=0;
    points.forEach(([d],i)=>{
      if (Math.abs(x(d)-target)<=Math.abs(x(points[closest][0])-target)) closest=i;
    });
    setSelected(closest);
  }
  return <figure className={s.equity}>
    <figcaption>
      <div><h3>Equity curve in pips</h3><span>1 Jan 2025 – 17 Dec 2026 · {last} New York trades</span></div>
      <div><strong>{format.format(pips)} pips</strong><span>{index===0?'Start':'Trade '+index} · {dateFormat.format(Date.parse(date))}</span></div>
    </figcaption>
    <div className={s.plot} role="slider" tabIndex={0} aria-label="Cumulative net pips by trade"
      aria-valuemin={0} aria-valuemax={last} aria-valuenow={index}
      aria-valuetext={date+', '+format.format(pips)+' pips'}
      onPointerMove={inspect} onPointerDown={inspect} onPointerLeave={e=>{if(e.pointerType==='mouse')setSelected(null)}}
      onKeyDown={e=>{
        const move={ArrowLeft:index-1,ArrowRight:index+1,ArrowDown:index-1,ArrowUp:index+1,Home:0,End:last}[e.key];
        if (typeof move==='number') {e.preventDefault();setSelected(Math.min(last,Math.max(0,move)));}
      }}>
      {[0,2000,4000,6000,8000].map(v=><span key={v} style={{top:y(v)/270*100+'%'}}>{v.toLocaleString('en-US')}</span>)}
      <svg viewBox="0 0 1000 270" preserveAspectRatio="none" aria-hidden="true">
        <defs><linearGradient id="area" x2="0" y2="1"><stop stopColor="#f1bc61" stopOpacity=".32"/><stop offset="1" stopColor="#f1bc61" stopOpacity="0"/></linearGradient></defs>
        {[0,2000,4000,6000,8000].map(v=><path key={v} d={'M0 '+y(v)+'H1000'} stroke="#ffffff20"/>)}
        <path d={'M'+x('2026-01-01')+' 0V252'} stroke="#ffffff55" strokeDasharray="5 6"/>
        <path d={path+'V252H0Z'} fill="url(#area)"/>
        <path d={path} fill="none" stroke="#f7c677" strokeLinejoin="round" strokeWidth="2" vectorEffect="non-scaling-stroke"/>
        <path d={'M'+x(date)+' 0V252'} stroke="#f7c677" opacity=".5"/>
      </svg>
      <i style={{left:x(date)/10+'%',top:y(pips)/270*100+'%'}}/>
    </div>
    <div className={s.axis}><span>Jan ’25</span><span>Jul ’25</span><span>Jan ’26</span><span>Jul ’26</span><span>Dec ’26*</span></div>
    <small>Cumulative net pips after each closed trade. Hover, tap or use the arrow keys to inspect the curve.</small>
  </figure>;
}
