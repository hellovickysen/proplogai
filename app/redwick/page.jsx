import { paymentPage } from '@/lib/redwick/automation.mjs';
import { name, disclaimer, backtest } from '@/lib/redwick/product.mjs';
import MonthlyResults from './MonthlyResults';
import Image from 'next/image';
import Countdown from './Countdown';
import Chart from './Chart';
import Waitlist from './Waitlist';
import historyData from './history.json';
import s from './redwick.module.css';

const title = name + ' | XAUUSD Indicator for TradingView';
const description = 'RedWick GoldPulse V1 helps prop firm traders compare XAUUSD setups with their risk limits. Replay Asian and New York sessions and review 450 simulated trades.';
export const metadata = {
  title, description, alternates: { canonical: '/redwick' },
  openGraph: { title, description, url: '/redwick', type: 'website' },
  twitter: { card: 'summary', title, description },
};

const questions = [
  ['Where can I use GoldPulse V1?', 'GoldPulse is a TradingView indicator for XAUUSD (gold against the US dollar). It focuses on the Asian and New York sessions. Replay times on this page are in Indian Standard Time.'],
  ['Does it place trades or track my prop firm limits?', 'No. GoldPulse marks setups on your chart. You choose whether to enter, set your position size and place your orders. Check your firm’s rules and remaining loss allowance separately.'],
  ['How should I read the backtest?', 'The chart adds up pips from closed trades. Maximum closed drawdown is the largest drop from a previous peak in that total. It excludes open losses, which your firm may count toward its limits.'],
  ['What happens when I join the waitlist?', 'You’ll receive a welcome email from Varun and a personal discount link when GoldPulse launches. Joining is free. You can unsubscribe at any time.', 'waitlist'],
];

function Brand() {
  return <span className={s.brand}>
    <Image src="/redwick/logo.png" alt="" width={52} height={52} />
    <span>RED<b>WICK</b></span>
  </span>;
}

function Access({live, url}) {
  if (live && !url) return <span className={s.label}>Checkout unavailable</span>;
  return <a className={s.access} href={live ? url : '#waitlist'}>{live ? 'Get GoldPulse V1' : 'Join the waitlist'}</a>;
}

function TraderGuide() {
  return <section id="traders" className={s.guide}>
    <div className={s.label}>For prop firm traders</div>
    <h2>Does this trade fit <em>your risk limit?</em></h2>
    <p>Whether you’re in an evaluation or trading a funded account, GoldPulse shows the price levels. You decide whether the trade fits your firm’s rules.</p>
    <ol>
      <li><h3>Choose your session</h3><p>Focus on the Asian or New York session. Wait for a marked setup during the hours you planned to trade.</p></li>
      <li><h3>Measure the risk</h3><p>Use the distance from entry to stop to estimate the loss at your position size. Allow for spread, fees and slippage.</p></li>
      <li><h3>Check your remaining limit</h3><p>If you have $80 left before your daily limit and the trade risks $100, the setup exceeds your limit. Check open losses and overall drawdown too.</p></li>
    </ol>
  </section>;
}

function Performance() {
  const { curve } = historyData;
  const min = Math.min(...curve), max = Math.max(...curve);
  const path = curve.map((value,i)=> (i?'L':'M')+(i*2)+' '+(220-200*(value-min)/(max-min)).toFixed(1)).join('');
  return <section className={s.section} id="performance">
    <div className={s.label}>GoldPulse V1 · 12-month backtest · {backtest.trades} trades</div>
    <h2><em>11 profitable months</em> in a row</h2>
    <p>Asian and New York sessions combined · {backtest.period}</p>
    <MonthlyResults months={historyData.months}/>
    <small className={s.context}>Every full month from January to November 2026 finished positive. Both partial Decembers (*) finished negative.</small>
    <div className={s.report}>
      <div className={s.stats}>{[[backtest.net,'Net pips'],[backtest.profitFactor,'Profit factor'],[backtest.winRate,'Win rate'],[backtest.drawdown,'Max closed drawdown (pips)']].map(([v,k])=><div key={k}><small>{k}</small><strong>{v}</strong></div>)}</div>
      <svg viewBox="0 0 900 240" role="img" aria-label="Cumulative backtest pips by closed trade, from zero to 11,814.63">
        <defs><linearGradient id="area" x2="0" y2="1"><stop stopColor="#f1bc61" stopOpacity=".27"/><stop offset="1" stopColor="#f1bc61" stopOpacity="0"/></linearGradient></defs>
        {[20,70,120,170,220].map(y=><path key={y} d={`M0 ${y}H900`} stroke="#ffffff17"/>)}
        <path d={path+'V240H0Z'} fill="url(#area)"/><path d={path} fill="none" stroke="#f7c677" strokeWidth="2.2"/>
      </svg>
      <div className={s.axis}><span>Trade 1</span><span>Cumulative pips by trade</span><span>Trade 450</span></div>
      <div className={s.sides}><span>Buy trades <b>+4,250.39 pips</b></span><span>Sell trades <b>+7,564.24 pips</b></span></div>
      <p>{backtest.wins} wins and {backtest.losses} losses. The longest losing streak was 7 trades. The strategy was selected using this backtest. The simulation assumes zero commission and counts a $0.10 move in gold as one pip. Live prices, costs and fills can differ.</p>
      <strong className={s.warning}>{disclaimer}</strong>
    </div>
  </section>;
}

export default function Redwick() {
  const live = process.env.REDWICK_SALES_OPEN === 'true';
  const url = live && process.env.REDWICK_INDICATOR_READY === 'true' && paymentPage(process.env.REDWICK_INDICATOR_URL);
  return <main className={s.page}>
    <header><div className={s.wrap}>
      <div className={s.identity}><Brand/><span>by PropLogAI</span></div>
      <nav><a href="#indicator">Indicator</a><a href="#performance">Backtest</a><a href="#traders">Prop firm traders</a><a href="#faq">FAQ</a></nav>
      <Access live={live} url={url}/>
    </div></header>
    {!live && <Countdown/>}
    <div className={s.wrap}>
      <section className={s.hero} id="indicator">
        <div className={s.ambient} aria-hidden="true">
          {[0,1].map(side=><svg key={side} viewBox="0 0 200 190" fill="currentColor">
            {[126,141,119,101,111,96,70,85,61,42,54,32].map((value,i,series)=>{
              const prior = series[i-1] ?? 152;
              const top = Math.min(prior,value);
              const height = Math.abs(prior-value);
              return <g key={i} opacity={value>prior ? .45 : 1}>
                <path stroke="currentColor" d={`M${i*17+6} ${top-9}v${height+21}`}/>
                <rect x={i*17+2} y={top} width="8" height={height} rx="1"/>
              </g>;
            })}
          </svg>)}
        </div>
        <div className={s.label}>TradingView indicator &nbsp; / &nbsp; XAUUSD only</div>
        <h1>RedWick <em>GoldPulse V1</em></h1>
        <p><strong>Built for prop firm traders.</strong> See the entry, stop-loss and target for Asian and New York gold setups. Check the risk against your daily loss limit before you trade.</p>
        <a className={s.guideLink} href="#traders">How to assess a setup <span aria-hidden="true">↓</span></a>
        <a className={s.highlight} href="#performance"><b>{backtest.net} net pips</b><span>{backtest.trades} trades · Simulated backtest ↓</span></a>
        <small className={s.caution}>{disclaimer}</small>
        {live ? <Access live={live} url={url}/> : <Waitlist/>}
      </section>
      <div className={s.showcase} id="replays">
        <div>
          <Chart/>
          <div className={s.caption}>
            <div><b>Two selected winning trades</b><p>Replay an Asian buy and a New York sell. The full backtest includes all 259 losses.</p></div>
            <a href="#performance">View backtest ↓</a>
          </div>
        </div>
        <TraderGuide/>
      </div>
      <Performance/>
      <section className={s.split} id="faq">
        <div><div className={s.label}>Before you join</div><h2>Frequently asked questions</h2><a href="mailto:support@proplogai.com">support@proplogai.com ↗</a></div>
        <div>{questions.filter(([, ,scope])=>!live || scope!=='waitlist').map(([question,answer])=>
          <details key={question}><summary>{question}</summary><p>{answer}</p></details>)}</div>
      </section>
      <div className={s.final}><h2>{live?'Get RedWick GoldPulse V1.':'Join early for a GoldPulse launch discount.'}</h2>
        <Access live={live} url={url}/>
      </div>
      <footer><div><Brand/><span className={s.creator}>Created by Varun</span></div><div><a href="/terms">Terms</a><a href="/privacy">Privacy</a><a href="/contact">Contact</a></div>
        <small>RedWick GoldPulse V1 is an educational charting tool. Trading involves risk of loss. {disclaimer}</small>
      </footer>
    </div>
  </main>;
}
