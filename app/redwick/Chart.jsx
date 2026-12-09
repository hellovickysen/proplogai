'use client';

import { useEffect, useState } from 'react';
import historyData from './history.json';
import s from './redwick.module.css';

const entryIndex = 33;
const { examples } = historyData;
const x = i => 10 + i * 10;

export default function Chart() {
  const [session, setSession] = useState(0);
  const [frame, setFrame] = useState(60);
  const [playing, setPlaying] = useState(false);
  const [marked, setMarked] = useState(true);
  const trade = examples[session];
  const {candles, entry, exit, duration, side, entryTime, exitTime, pips} = trade;
  const high = Math.max(...candles.map(row => row[1]), entry, exit);
  const low = Math.min(...candles.map(row => row[2]), entry, exit);
  const y = value => 44 + (high-value) * 222 / (high-low);
  const entered = marked && frame > entryIndex;
  const closed = marked && frame > entryIndex + duration;
  const result = pips > 0 ? '#45e1b0' : '#ff7277';
  const [hour, minute] = entryTime.split(':').map(Number);
  function time(i) {
    const mins = hour*60 + minute + i-entryIndex;
    return [Math.floor(mins/60),mins%60].map(v=>String(v).padStart(2,'0')).join(':');
  }

  useEffect(() => {
    if (!playing) return;
    if (frame >= candles.length) { setPlaying(false); return; }
    const timer = setTimeout(()=>setFrame(frame+1), 145);
    return () => clearTimeout(timer);
  }, [playing, frame, candles.length]);

  return <figure className={s.chart}>
    <div className={s.bar}>
      <strong><i>Au</i> XAUUSD <small>1m</small></strong>
      <div className={s.tabs} role="group" aria-label="Trading session">
        {examples.map((example,i)=><button key={example.session} aria-pressed={session===i}
          onClick={()=>{setSession(i);setPlaying(false);setFrame(60)}}>{example.session}</button>)}
      </div>
    </div>
    <div className={s.comparison} role="group" aria-label="Compare chart views">
      <button aria-pressed={!marked} onClick={()=>setMarked(false)}>Candles only</button>
      <button aria-pressed={marked} onClick={()=>setMarked(true)}>With RedWick</button>
    </div>
    <svg className={s.plot} viewBox="0 0 690 310" role="img" aria-label={trade.session+' session, '+(marked?'historical '+side+' trade':'candles only')+' on '+trade.date}>
      <defs><pattern id="grid" width="60" height="44" patternUnits="userSpaceOnUse">
        <path d="M60 0H0V44" stroke="#ffffff" strokeOpacity=".12" fill="none"/>
      </pattern></defs>
      <rect width="610" height="282" fill="url(#grid)"/>
      {[0,1,2,3,4,5].map(i=>{
        const price = high-(high-low)*i/5;
        return <g key={i} fontSize="12" fill="#979ca8">
          <text x={x(i*10)} y="301">{time(i*10)}</text>
          {(!marked || (Math.abs(y(price)-y(entry))>18 && Math.abs(y(price)-y(exit))>18)) && <text x="622" y={y(price)+4}>{price.toFixed(2)}</text>}
        </g>;
      })}
      {entered && <rect x={x(entryIndex)} y={Math.min(y(entry),y(exit))} width={Math.min(duration,frame-entryIndex)*10} height={Math.abs(y(entry)-y(exit))} fill={result} opacity=".09"/>}
      {candles.slice(0,frame).map(([open,h,l,close],i)=>{
        const color = open<close?'#26cda0':'#ff5965';
        return <g key={i}><path d={`M${x(i)} ${y(h)}V${y(l)}`} stroke={color} strokeWidth="1.6"/>
          <rect x={x(i)-3.4} y={Math.min(y(open),y(close))} height={Math.max(1.7,Math.abs(y(close)-y(open)))} width="6.8" fill={color} rx=".6"/></g>;
      })}
      {[[entry,entryIndex,side.toUpperCase(),'#ffce72',entered],[exit,entryIndex+duration,'EXIT',result,closed]].map(([price,i,label,color,visible])=> visible &&
        <g key={label} fontWeight="600" fontSize="13" textAnchor="middle">
          <path d={`M${x(i)} ${y(price)}H615`} stroke={color} strokeDasharray="4 4"/>
          <circle cx={x(i)} cy={y(price)} r="4" fill={color} stroke="#111"/>
          <rect x="613" width="75" y={y(price)-12} height="24" rx="4" fill={color}/>
          <text x="650" y={y(price)+4} fill="#111">{price.toFixed(3)}</text>
          <g transform={`translate(${x(i)} ${y(price) + (price===Math.max(entry,exit)?-32:32)})`}>
            <rect x="-28" y="-12" width="56" height="24" rx="4" fill={color}/>
            <text y="5" fill="#111">{label}</text>
          </g>
        </g>)}
    </svg>
    <div className={s.controls}>
      <button onClick={()=>{if(frame===60)setFrame(23);setPlaying(!playing)}}>
        <span>{playing?'Ⅱ':'▶'}</span> {playing?'Pause':frame===60?'Replay trade':'Resume'}
      </button>
      <span>{entered?side+' '+entryTime+(closed?' → '+exitTime:'')+' IST':trade.session+' session'}</span>
      <b style={{color:closed?result:undefined}}>{closed?(pips>0?'+':'')+pips.toFixed(2)+' pips':time(frame-1)}</b>
    </div>
    <figcaption>{trade.date} · Reconstructed backtest with FTMO candles. RedWick markers show recorded fills, which may differ from chart prices.</figcaption>
  </figure>;
}
