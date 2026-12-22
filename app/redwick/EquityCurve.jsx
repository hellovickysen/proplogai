'use client';

import { useState } from 'react';
import { formatPips } from '@/lib/redwick/product.mjs';
import s from './performance.module.css';

const dateFormat=new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});

export default function EquityCurve({points,tradeCount}) {
  const [selected,setSelected]=useState(null);
  const last=points.length-1;
  const index=selected ?? last;
  const start=Date.parse(points[0][0]), end=Date.parse(points[last][0]);
  const values=points.map(([,pips])=>pips);
  const floor=Math.floor(Math.min(0,...values)/1000)*1000;
  const ceiling=Math.max(2000,Math.ceil(Math.max(...values)/2000)*2000);
  const ticks=[...new Set([floor,0,...Array.from({length:ceiling/2000},(_,i)=>(i+1)*2000)])];
  const x=date=>1000*(Date.parse(date)-start)/(end-start);
  const y=value=>252-230*(value-floor)/(ceiling-floor);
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
      <div><h3>Cumulative equity curve in pips</h3><span>{dateFormat.format(start)} – {dateFormat.format(end)} · {tradeCount} trades</span></div>
      <div><strong data-negative={pips<0}>{formatPips(pips)} pips</strong><span>{index===0?'Start':'Through '+dateFormat.format(Date.parse(date))}</span></div>
    </figcaption>
    <div className={s.plot} role="slider" tabIndex={0} aria-label="Cumulative net pips at monthly reporting points"
      aria-valuemin={0} aria-valuemax={last} aria-valuenow={index}
      aria-valuetext={date+', '+formatPips(pips)+' pips'}
      onPointerMove={inspect} onPointerDown={inspect} onPointerLeave={e=>{if(e.pointerType==='mouse')setSelected(null)}}
      onKeyDown={e=>{
        const move={ArrowLeft:index-1,ArrowRight:index+1,ArrowDown:index-1,ArrowUp:index+1,Home:0,End:last}[e.key];
        if (typeof move==='number') {e.preventDefault();setSelected(Math.min(last,Math.max(0,move)));}
      }}>
      {ticks.map(v=><span key={v} style={{top:y(v)/270*100+'%'}}>{v.toLocaleString('en-US')}</span>)}
      <svg viewBox="0 0 1000 270" preserveAspectRatio="none" aria-hidden="true">
        <defs><linearGradient id="area" x2="0" y2="1"><stop stopColor="#f1bc61" stopOpacity=".32"/><stop offset="1" stopColor="#f1bc61" stopOpacity="0"/></linearGradient></defs>
        {ticks.map(v=><path key={v} d={'M0 '+y(v)+'H1000'} stroke={v===0?'#ffffff55':'#ffffff20'}/>)}
        <path d={path+'V'+y(0)+'H0Z'} fill="url(#area)"/>
        <path d={path} fill="none" stroke="#f7c677" strokeLinejoin="round" strokeWidth="2" vectorEffect="non-scaling-stroke"/>
        <path d={'M'+x(date)+' 0V252'} stroke="#f7c677" opacity=".5"/>
      </svg>
      <i style={{left:x(date)/10+'%',top:y(pips)/270*100+'%'}}/>
    </div>
    <div className={s.axis}><span>Jan ’25</span><span>Jul ’25</span><span>Jan ’26</span><span>Jul ’26</span><span>Dec ’26*</span></div>
    <small>Cumulative net pips across both calendar years, including months with losses in 2025. The chart connects monthly totals. Individual trades and intraday fluctuations are not visible. Hover, tap or use arrow keys to explore.</small>
  </figure>;
}
