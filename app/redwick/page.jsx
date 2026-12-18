import { paymentPage } from '@/lib/redwick/automation.mjs';
import { name, disclaimer, backtest } from '@/lib/redwick/product.mjs';
import { performance } from '@/lib/redwick/performance.mjs';
import EquityCurve from './EquityCurve';
import perf from './performance.module.css';
import MonthlyResults from './MonthlyResults';
import Image from 'next/image';
import Countdown from './Countdown';
import Chart from './Chart';
import CertificateGallery from './CertificateGallery';
import Waitlist from './Waitlist';
import historyData from './history.json';
import { policyLinks } from './legal-content.mjs';
import WaitlistTracking from './WaitlistTracking';
import s from './redwick.module.css';

const title = name + ' | XAUUSD Indicator for TradingView';
const description = 'RedWick GoldPulse V1 helps prop firm traders compare XAUUSD setups with their risk limits. Review the 2026 New York backtest and the equity curve since January 2025.';
export const metadata = {
  title, description, alternates: { canonical: '/redwick' },
  openGraph: { title, description, url: '/redwick', type: 'website', siteName: 'RedWick by PropLogAI',
    images: [{url:'/redwick/social-preview.png',width:1200,height:630,alt:'RedWick GoldPulse V1 — XAUUSD indicator for the New York session. Join the waitlist.'}] },
  twitter: { card: 'summary_large_image', title, description, images:['/redwick/social-preview.png'] },
};

const questions = [
  ['Where can I use GoldPulse V1?', 'GoldPulse is a TradingView indicator designed for XAUUSD (gold against the US dollar) during the New York session. Replay times on this page are in Indian Standard Time.'],
  ['Who is GoldPulse designed for?', 'Gold traders working through prop firm evaluations, trading funded accounts or practising on demo can use its marked price levels to assess setups against their individual risk limits.'],
  ['Do I need a paid TradingView subscription?', 'GoldPulse supports both free and paid TradingView plans, including Premium. You need your own TradingView account. Chart and alert limits depend on your TradingView plan.'],
  ['Does GoldPulse execute orders?', 'No. GoldPulse marks setups on your chart. You decide whether to enter, set position size and place your own orders.'],
  ['How can I use GoldPulse with end-of-day drawdown rules?', 'Compare the historical EOD and estimated intraday drawdown figures with your own firm’s rules. Before entering, calculate the potential stop loss at your position size and check your remaining daily and overall limits. GoldPulse cannot see your actual account equity or firm limits.'],
  ['How should I read the backtest?', 'The monthly and risk figures cover 2026 through 17 December. The equity curve starts in January 2025. The report is simulated and assumes zero commission and slippage. Actual results can differ because of costs, price feeds and execution. Past results do not guarantee future results.'],
  ['How much does GoldPulse cost?', 'Monthly and annual pricing will be revealed at launch. The annual plan saves approximately 58% compared with twelve monthly purchases. Join the waitlist to receive an early launch discount. The final price and any applicable taxes will be shown before payment.'],
  ['How will I receive access after payment?', 'After checkout, provide your correct TradingView username and payment reference through the stated support channel. We aim to activate your invite-only access within 48 hours on business days once both have been verified.'],
  ['How long will my access last?', 'Monthly access lasts for one month and annual access lasts for one year from activation. The proposed arrangement is manual renewal. Final billing and renewal arrangements will be stated before purchase.'],
  ['Can I request a refund?', <>Yes. Request a refund within seven calendar days after activation. Refunded access is revoked. Other applicable consumer remedies remain available. Read the <a href="/redwick/refund-policy">GoldPulse refund policy</a> for details.</>],
  ['Where can I get support?', <>Email <a href="mailto:support@proplogai.com">support@proplogai.com</a> for access, payment or account questions. Never share your TradingView password or card details.</>],
  ['What happens when I join the waitlist?', 'You’ll receive a welcome email from Varun and a personal discount link when GoldPulse launches. Joining is free. You can unsubscribe at any time.', 'waitlist'],
];

function Brand() {
  return <span className={s.brand}>
    <Image src="/redwick/logo.png" alt="" width={52} height={52} />
    <span>RED<b>WICK</b></span>
  </span>;
}

function Access({live, url, location}) {
  if (live && !url) return <span className={s.label}>Checkout unavailable</span>;
  return <a className={s.access} href={live ? url : '#waitlist'} data-waitlist-cta={live ? undefined : location}>{live ? 'Get GoldPulse V1' : 'Join the waitlist'}</a>;
}

function TraderPitch({live, url}) {
  const audiences = [
    {
      title:'Your challenge deserves a plan',
      copy:'Stop second-guessing where your risk begins. See the distance to your stop and choose a position size that fits your daily loss limit.',
      icon:<><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/></>,
    },
    {
      title:'Trade your funded account with purpose',
      copy:'When a setup appears, see the levels together and decide whether the potential move is worth the risk. You stay in control of every trade.',
      icon:<path d="M12 3 4 6v5c0 5 4 8 8 10 4-2 8-5 8-10V6z M8.5 12l2.5 2.5 4.5-5"/>,
    },
    {
      title:'Build confidence before going live',
      copy:'Practise on demo and explore the New York replays. Compare your decisions with recorded trades and develop a routine you can follow.',
      icon:<><path d="M3 11a9 9 0 1 1 2 7M3 5v6h6"/><path d="M11 9v6l5-3z"/></>,
    },
  ];
  return <section id="traders" className={s.guide}>
    <div className={s.label}>XAUUSD · New York session</div>
    <h2>Your prop firm rules deserve <em>a clearer plan.</em></h2>
    <p>When your prop firm measures drawdown at the end of the day, every decision affects your remaining buffer. GoldPulse marks the entry, stop and target so you can assess each New York gold setup against your own risk limits.</p>
    <a href="#performance" className={s.eodHighlight}>
      <span>2026 New York · simulated backtest</span>
      <strong>{report.eod.toFixed(2)} <small>pips</small></strong>
      <b>Maximum end-of-day drawdown</b>
      <span>Largest decline between session closes, measured from a previous peak. 1 Jan – 17 Dec 2026.</span>
      <span>Estimated intraday drawdown {report.intraday.toFixed(2)} pips · View full results ↓</span>
    </a>
    <ul>
      {audiences.map(({title,copy,icon})=><li key={title}>
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round">{icon}</svg>
        <h3>{title}</h3><p>{copy}</p>
      </li>)}
    </ul>
    <Access live={live} url={url} location="prop_firm"/>
  </section>;
}

const report = performance(historyData.trades);

function BacktestHighlight() {
  const losing = report.months.filter(value => value < 0).length;
  return <a className={s.highlight} href="#performance">
    <span className={s.period}>Simulated backtest · {backtest.period}</span>
    <strong><em>{losing} losing {losing===1?'month':'months'}</em> in 2026</strong>
    <span className={s.monthStrip} aria-hidden="true">
      {['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec*'].map((label,i)=>
        <span key={label} data-state={report.months[i]===null?'idle':report.months[i]<0?'loss':i===11?'partial':'gain'}>{label}</span>)}
    </span>
    <span className={s.monthNote}>February had no trades. <span>*December is ongoing.</span></span>
    <span className={s.summary}><b>{backtest.net} net pips</b><span>{backtest.trades} New York trades ↓</span></span>
  </a>;
}

function Performance() {
  const r=report;
  const pips=n=>n.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
  const risks=[
    ['Max EOD drawdown',r.eod,'Largest decline from a previous peak, measured at New York session closes.'],
    ['Est. intraday drawdown',r.intraday,'Includes floating losses measured from the highest prior session close.'],
    ['Max floating loss',r.floating,'Largest adverse move on a single trade, including its final loss.'],
    ['Max daily loss',r.worstDay,'Largest net loss across all trades in one New York session.']
  ];
  return <section className={s.section} id="performance">
    <div className={s.label}>New York session · Simulated backtest</div>
    <h2><em className={s.positivePips}>{backtest.net} net pips</em> in 2026</h2>
    <p>XAUUSD · {backtest.period}</p>
    <div className={s.report}>
      <div className={s.stats}>{[[backtest.winRate,'Win rate'],[backtest.profitFactor,'Profit factor'],[backtest.trades,'Trades'],[backtest.wins+' / '+backtest.losses,'Wins / losses']].map(([v,k])=>
        <div key={k}><small>{k}</small><strong>{v}</strong></div>)}</div>
      <MonthlyResults months={r.months}/>
      <div className={s.sides}><span>58 buys <b>+{pips(r.buy)} pips</b></span><span>80 sells <b>+{pips(r.sell)} pips</b></span></div>
      <h3 className={perf.riskTitle}>Drawdown and streaks <span>2026 only</span></h3>
      <dl className={perf.risks}>{risks.map(([label,value,detail])=>
        <div key={label}><dt>{label}</dt><dd>{pips(value)} <span>pips</span></dd><dd>{detail}</dd></div>)}</dl>
      <div className={perf.streaks}><span>Longest winning streak <b>{r.winStreak} trades</b></span>
        <span>Longest losing streak <b>{r.lossStreak} trades</b></span></div>
      <p>Drawdown starts from zero on 1 January 2026. The intraday estimate uses each trade’s reported adverse excursion. Actual floating losses can differ.</p>
      <strong className={s.warning}>{disclaimer}</strong>
    </div>
    <EquityCurve points={r.curve}/>
    <p className={perf.source}>Source · V4.3.29 New York backtest on OANDA XAUUSD. One pip represents a $0.10 move in gold. The simulation assumes zero commission and slippage. Live prices and execution can differ.</p>
    <aside className={s.riskNotice} aria-label="Trading risk disclosure">
      <strong>Trading risk &amp; historical performance</strong>
      <p>GoldPulse is an educational charting tool. Gold trading involves the risk of significant losses. Historical backtests and Bar Replay are simulated. Individual trading outcomes and actual drawdowns can differ. {disclaimer} Always assess your own risk and prop firm rules.</p>
      <a href="/redwick/risk-disclaimer">Read the full risk disclosure ↗</a>
    </aside>
  </section>;
}

function LockedPrice() {
  return <div className={s.lockedPrice}>
    <strong aria-hidden="true">₹•••••</strong>
    <span><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/></svg>Price revealed at launch</span>
  </div>;
}

function AccessPlans() {
  return <section className={s.section} id="pricing">
    <div className={s.label}>GoldPulse V1 · Planned pricing</div>
    <h2>Choose your <em>access plan.</em></h2>
    <p>Join the waitlist to unlock your exclusive early launch discount. Works with TradingView Free and Premium.</p>
    <div className={s.planGrid}>
      <article className={s.plan}>
        <h3>Monthly access</h3>
        <LockedPrice/>
        <p>One month of GoldPulse V1 access.</p>
        <Access live={false} location="monthly_plan"/>
      </article>
      <article className={s.plan} data-featured="true">
        <span className={s.saving}>Save 58%</span>
        <h3>Annual access</h3>
        <LockedPrice/>
        <p>One year of GoldPulse V1 access.</p>
        <Access live={false} location="annual_plan"/>
      </article>
    </div>
    <p className={s.planNote}>Early launch discount for waitlist members · Seven-day refund window after activation.</p>
    <div className={s.policyInline}><a href="/redwick/terms">Indicator terms</a><a href="/redwick/refund-policy">Refund policy</a></div>
  </section>;
}

export default function Redwick() {
  const live = process.env.REDWICK_SALES_OPEN === 'true';
  const url = live && process.env.REDWICK_INDICATOR_READY === 'true' && paymentPage(process.env.REDWICK_INDICATOR_URL);
  return <main className={s.page}>
    {!live && <WaitlistTracking/>}
    <header><div className={s.wrap}>
      <div className={s.identity}><Brand/><span>by PropLogAI</span></div>
      <nav><a href="#indicator">Indicator</a><a href="#performance">Backtest</a><a href="#traders">Who it’s for</a><a href="#faq">FAQ</a></nav>
      <Access live={live} url={url} location="header"/>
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
        <p><strong>Built for prop firm traders.</strong> See the entry, stop-loss and target for New York gold setups. Check the risk against your daily loss limit before you trade.</p>
        <a className={s.guideLink} href="#traders">Who is GoldPulse for? <span aria-hidden="true">↓</span></a>
        <BacktestHighlight/>
        <small className={s.caution}>{disclaimer}</small>
        {live ? <Access live={live} url={url}/> : <Waitlist/>}
      </section>
      <div className={s.showcase} id="replays">
        <div className={s.chartColumn}>
          <figure className={s.chart}>
            <div className={s.bar}>
              <strong><i>Au</i> XAUUSD <small>New York</small></strong>
              <span className={s.tvBadge}>TradingView Bar Replay</span>
            </div>
            <a className={s.tvImage} href="/redwick/tradingview-replay.png" target="_blank" rel="noopener noreferrer"
              aria-label="Open full-size TradingView replay screenshot">
              <Image src="/redwick/tradingview-replay.png" width={2416} height={1142} alt="TradingView Bar Replay showing a New York XAUUSD buy at 3686.07 and target reached at 3706.07, with 200 pips gained."
                sizes="(max-width:1050px) 91vw, 740px"/>
              <span aria-hidden="true">View full chart ↗</span>
            </a>
            <div className={s.tvMetrics}>
              <div><small>Entry</small><strong>3,686.07</strong></div>
              <div><small>Target reached</small><strong>3,706.07</strong></div>
              <div><small>Replay result</small><strong className={s.tvPips}>+200 pips</strong></div>
            </div>
            <figcaption>Selected historical replay using TradingView · screenshot captured 18 Dec 2026 (IST).</figcaption>
          </figure>
          <div className={s.caption}>
            <div><b>See GoldPulse on a real TradingView chart</b><p>Follow the marked entry and target. The 2026 backtest includes all 66 losses.</p></div>
            <a href="#performance">View backtest ↓</a>
          </div>
          <details className={s.extraReplays}>
            <summary>Explore two interactive trade replays</summary>
            <Chart examples={historyData.examples}/>
          </details>
        </div>
        <TraderPitch live={live} url={url}/>
        <div className={s.certificateColumn}><CertificateGallery/></div>
      </div>
      <Performance/>
      {!live && <AccessPlans/>}
      <section className={s.split} id="faq">
        <div className={s.faqIntro}><div className={s.label}>Before you join</div><h2>Frequently asked questions</h2><a href="mailto:support@proplogai.com">support@proplogai.com ↗</a><div className={s.faqAction}><Access live={live} url={url} location="faq"/></div></div>
        <div>{questions.filter(([, ,scope])=>!live || scope!=='waitlist').map(([question,answer])=>
          <details key={question}><summary>{question}</summary><p>{answer}</p></details>)}</div>
      </section>
      <div className={s.final}><h2>{live?'Get RedWick GoldPulse V1.':'Unlock your early launch discount.'}</h2>
        <Access live={live} url={url} location="footer"/>
      </div>
      <footer><div><Brand/><span className={s.creator}>by PropLogAI</span></div><div className={s.policyLinks}>{policyLinks.map(({href,label})=><a key={href} href={href}>{label}</a>)}<a href="mailto:support@proplogai.com">Contact</a></div>
        <small>RedWick GoldPulse V1 is an educational charting tool. Trading involves risk of loss. {disclaimer}</small>
      </footer>
    </div>
  </main>;
}
