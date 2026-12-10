'use client';

import Image from 'next/image';
import { useState } from 'react';
import s from './bundle.module.css';

const products = [
  {
    name: 'Indicator', title: 'RedWick Hybrid', version: 'V1.7',
    label: 'TradingView indicator',
    text: 'See the entry, stop and target for an XAUUSD setup directly on your chart. Follow the Asian or New York session with the same indicator.',
    terms: 'Lifetime access and future updates',
    icon: 'M5 3v18m-2-14h4v8H3zM12 1v18m-2-15h4v8h-4zM19 6v16m-2-11h4v8h-4z',
  },
  {
    name: 'Course', title: 'Prop Firm Readiness', label: 'Hinglish video course',
    text: 'Learn how to read gold charts, size a position and check the rules of your chosen firm. Bring your trades to three personal 30-minute sessions.',
    terms: 'Lifetime course access',
    icon: 'M2 6h20v14H2zM9 10l6 3-6 3zM6 2h12',
  },
  {
    name: 'Journal', title: 'PropLogAI Elite', label: 'Trading journal',
    text: 'Log each setup, attach a screenshot and review how closely you followed your plan. See what changes after a losing trade.',
    terms: '12 months included · No auto-renewal',
    icon: 'M3 2v19h19M8 17v-5m5 5V7m5 10V3',
  },
];

function Setup({trade}) {
  const {entry, exit, candles, duration, entryTime, exitTime} = trade;
  const high = Math.max(...candles.map(row=>row[1]));
  const low = Math.min(...candles.map(row=>row[2]));
  const y = price => 45 + (high-price)*213/(high-low);
  const x = index => 4 + index*12;
  const start = 18;
  const entryX = x(33-start);
  const exitX = x(33-start+duration);
  return <>
    <div className={s.instrument}><strong>XAUUSD</strong><span>{trade.session} session</span><span>{trade.date}</span></div>
    <svg viewBox="0 0 580 291" className={s.chart} role="img" aria-label={`Selected backtest. Buy at ${entry}, exit at ${exit}.`}>
      <defs>
        <pattern id="bundle-grid" width="60" height="44" patternUnits="userSpaceOnUse">
          <path d="M60 0H0V44" stroke="#ffffff17" fill="none"/>
        </pattern>
        <linearGradient id="bundle-zone" x2="0" y2="1"><stop stopColor="#42dca9" stopOpacity=".22"/><stop offset="1" stopColor="#42dca9" stopOpacity=".025"/></linearGradient>
      </defs>
      <rect width="580" height="291" fill="url(#bundle-grid)"/>
      <rect x={entryX} y={y(exit)} width={exitX-entryX} height={y(entry)-y(exit)} fill="url(#bundle-zone)"/>
      {candles.slice(start,55).map(([open,h,l,close],i)=>{
        const color = close>open?'#48ddb0':'#ef6572';
        return <g key={i} fill={color}><path d={`M${x(i)} ${y(h)}V${y(l)}`} stroke={color} strokeWidth="1.5"/>
          <rect x={x(i)-3.7} y={Math.min(y(open),y(close))} width="7.4" height={Math.max(2,Math.abs(y(open)-y(close)))} rx="1"/></g>;
      })}
      {[[entryX,entry,'BUY',entryTime,'#ffcf79',1],[exitX,exit,'EXIT',exitTime,'#48ddb0',-1]].map(([cx,price,name,time,color,dir])=>
        <g key={name} fontWeight="600">
          <path d={`M${cx} ${y(price)}H463`} stroke={color} strokeDasharray="5 4"/>
          <path d={`M${cx} ${y(price)}v${dir*44}`} stroke={color} strokeWidth="1.5"/>
          <circle cx={cx} cy={y(price)} r="9" fill={color} opacity=".22"/>
          <circle cx={cx} cy={y(price)} r="4.5" fill={color} stroke="#111"/>
          <rect x={cx-58} y={y(price)+dir*47-16} width="116" height="32" rx="6" fill={color}/>
          <text textAnchor="middle" x={cx} y={y(price)+dir*47+6} fill="#101215" fontSize="17">{name} {time}</text>
          <text textAnchor="end" x="573" y={y(price)+6} fill={color} fontSize="19">{price.toFixed(3)}</text>
        </g>)}
    </svg>
    <figcaption>Selected backtest · Reconstructed with FTMO candles · Times in IST</figcaption>
  </>;
}

export default function BundlePreview({trade, modules, ready}) {
  const [index,setIndex] = useState(0);
  const product = products[index];
  return <section className={s.bundle} id="included">
    <div className={s.heading}>
      <span>Inside the lifetime bundle</span>
      <div role="group" aria-label="Preview a bundle product" className={s.options}>
        {products.map(({name,icon},i)=><button key={name} aria-pressed={index===i} onClick={()=>setIndex(i)}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true"><path d={icon}/></svg>{name}
        </button>)}
      </div>
    </div>
    <div className={s.stage} key={index}>
      <div className={s.copy}>
        <div className={s.identity}><Image src="/redwick/logo.png" width={50} height={50} alt=""/>{product.label}</div>
        <h2>{product.title}{product.version && <> <em>{product.version}</em></>}</h2>
        <p>{product.text}</p>
        <strong>{product.terms}</strong>
        {index===1 && <a href="#course">Explore the curriculum ↓</a>}
      </div>
      <figure>
        {index===0 && <Setup trade={trade}/>}
        {index===1 && <>
          <div className={s.instrument}><strong>{ready?'Curriculum':'Planned curriculum'}</strong><span>{modules.length} modules</span></div>
          <ol>{modules.map((title,i)=><li key={title}><span>0{i+1}</span>{title}</li>)}</ol>
        </>}
        {index===2 && <>
          <Image src="/redwick/analytics.webp" width="960" height="363" alt="PropLogAI discipline overview with rule adherence, setup adherence and position sizing"/>
          <figcaption>PropLogAI Elite · Demo account with sample data</figcaption>
        </>}
      </figure>
    </div>
  </section>;
}
