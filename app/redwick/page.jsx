import BuyPlan from './BuyPlan';
import { trial, trialLabel, trialPrice } from '@/lib/redwick/trial.mjs';
import { paymentPage } from '@/lib/redwick/automation.mjs';
import { disclaimer, lastTwelveMonths, calendar2026, monthlyResults, monthlyEquity, equityTradeCount, formatPips } from '@/lib/redwick/product.mjs';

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
import AnalyticsPreferences from './AnalyticsPreferences';
import s from './redwick.module.css';

const title = 'RedWick Gold Pulse Indicator | XAUUSD on TradingView';
const description = `RedWick Gold Pulse Indicator is built for XAUUSD prop firm traders. Explore the 2026 simulated backtest with ${calendar2026.net} net pips, monthly results and drawdown metrics.`;
const socialImage = '/redwick/tradingview-replay.png';
export const metadata = {
  title, description, alternates: { canonical: '/redwick' },
  openGraph: { title, description, url: '/redwick', type: 'website', siteName: 'RedWick by PropLogAI',
    images: [{url:socialImage,width:2416,height:1142,alt:'RedWick Gold Pulse Indicator on a one-minute XAUUSD TradingView replay.'}] },
  twitter: { card: 'summary_large_image', title, description, images:[socialImage] },
};

const questions = [
  ['Where can I use Gold Pulse Indicator?', 'Gold Pulse is a TradingView indicator designed for XAUUSD (gold against the US dollar). Replay times on this page are in Indian Standard Time.'],
  ['Who is Gold Pulse designed for?', 'Gold traders working through prop firm evaluations, trading funded accounts or practising on demo can use its marked price levels to assess setups against their individual risk limits.'],
  ['Do I need a paid TradingView subscription?', 'Gold Pulse supports both free and paid TradingView plans, including Premium. You need your own TradingView account. Chart and alert limits depend on your TradingView plan.'],
  ['Does Gold Pulse execute orders?', 'No. Gold Pulse marks setups on your chart. You decide whether to enter, set position size and place your own orders.'],
  ['How can I use Gold Pulse with end-of-day drawdown rules?', 'Compare the historical entry-date daily drawdown and estimated intraday figures with your own firm’s rules. Your firm may use different live equity or daily reset calculations. Before entering, calculate the potential stop loss at your position size and check your remaining daily and overall limits. Gold Pulse cannot see your actual account equity or firm limits.'],
  ['How should I read the backtest?', 'The calendar-year results cover 1 January through 18 December 2026. The summary and drawdown statistics cover the same calendar-year period. The rolling 12-month detailed table also ends on 18 December 2026. The cumulative curve begins in January 2025 and connects monthly reporting points. Actual results can differ because of costs, price feeds and execution. Past results do not guarantee future results.'],
  [`How does the ${trialLabel} work?`, `Pay ${trialPrice} once in Indian rupees. Your ${trial.days} days start when we activate the Gold Pulse Indicator on your TradingView account. Access expires automatically. There’s no recurring charge.`],
  ['How much does Gold Pulse cost after the trial?', 'You can subscribe directly for ₹2,999 a month or ₹29,990 a year. Monthly plans bill up to 60 times and yearly plans up to 5 times. Both renew automatically unless you cancel sooner. The ₹99 trial ends after 10 days without starting a subscription.'],
  ['How will I receive access after payment?', 'Enter your exact TradingView username at checkout. We verify your payment and grant access manually. We aim to activate your invite-only access within 48 hours on business days once both have been verified.'],
  ['How long will my access last?', 'Your 10-day trial starts at activation and expires automatically. A subscription renews monthly or yearly for up to five years unless you cancel sooner.'],
  ['Can I request a refund?', <>Yes. Request a refund within seven calendar days after activation. Refunded access is revoked. Other applicable consumer remedies remain available. Read the <a href="/redwick/refund-policy">Gold Pulse refund policy</a> for details.</>],
  ['Where can I get support?', <>Email <a href="mailto:support@proplogai.com">support@proplogai.com</a> for access, payment or account questions. Never share your TradingView password or card details.</>],
  ['What happens when I join the waitlist?', 'Joining is free. We’ll email you when the paid trial opens. You decide whether to buy access. You can unsubscribe at any time.', 'waitlist'],
];

function Brand() {
  return <span className={s.brand}>
    <Image src="/redwick/logo.png" alt="" width={52} height={52} />
    <span>RED<b>WICK</b></span>
  </span>;
}

function Access({live, location}) {
  return <a className={s.access} href={live ? '#pricing' : '#waitlist'} data-waitlist-cta={live ? undefined : location}>
    {live ? 'Choose a plan' : 'Join the waitlist'}
  </a>;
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
      copy:'Practise on demo and explore the trade replays. Compare your decisions with recorded trades and develop a routine you can follow.',
      icon:<><path d="M3 11a9 9 0 1 1 2 7M3 5v6h6"/><path d="M11 9v6l5-3z"/></>,
    },
  ];
  return <section id="traders" className={s.guide}>
    <div className={s.label}>XAUUSD · TradingView indicator</div>
    <h2>Your prop firm rules deserve <em>a clearer plan.</em></h2>
    <p>When your prop firm measures drawdown at the end of the day, every decision affects your remaining buffer. Gold Pulse marks the entry, stop and target so you can assess each gold setup against your own risk limits.</p>
    <a href="#performance" className={s.eodHighlight}>
      <span>2026 · Simulated backtest</span>
      <strong>{calendar2026.eod.toFixed(2)} <small>pips</small></strong>
      <b>Maximum end-of-day drawdown</b>
      <span>Largest decline between daily results, grouped by trade entry date (IST). 1 Jan – 18 Dec 2026.</span>
      <span>Estimated floating drawdown {calendar2026.intraday.toFixed(2)} pips · View full results ↓</span>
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

function BacktestHighlight() {
  const r=calendar2026;
  return <a className={s.highlight} href="#performance">
    <span className={s.period}>Simulated backtest · {r.period}</span>
    <span className={s.heroNet}><b>{r.net}</b><span>net pips in 2026</span></span>
    <strong><em>{r.losingMonths} losing months</em> in 2026</strong>
    <span className={s.monthStrip} aria-hidden="true">
      {r.months.map(({date,label,trades,net})=>
        <span key={date} data-state={!trades?'idle':net<0?'loss':date==='2026-12-18'?'partial':'gain'}>{date==='2026-12-18'?'Dec*':label}</span>)}
    </span>
    <span className={s.monthNote}>11 of 11 completed months profitable. <span>*December is ongoing.</span></span>
    <span className={s.summary}><span>{r.trades} trades in 2026</span><b>Explore the results ↓</b></span>
  </a>;
}

const pips = value => value.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})+' pips';
const signedPips = value => formatPips(value)+' pips';
const metrics = [
  ['Total trades','trades'],
  ['Trading days','tradingDays'],
  ['Winning trades','wins'],
  ['Losing trades','losses'],
  ['Breakeven trades','breakevenTrades'],
  ['Trade accuracy','winRate'],
  ['Profitable days','profitableDays'],
  ['Losing days','losingDays'],
  ['Breakeven days','breakevenDays'],
  ['Day accuracy','dayAccuracy',null,true],
  ['Gross profit','grossProfit',signedPips],
  ['Gross loss','grossLoss',signedPips],
  ['Net profit','netPips',signedPips,true],
  ['Profit factor','profitFactor',null,true],
  ['Average profit per trade','averageProfit',pips],
  ['Average holding time (2026)','averageHoldingTime',null,false,calendar2026],
  ['Average monthly profit','averageMonthly',pips],
  ['Average profit per trading day','averageTradingDay',pips],
  ['Max EOD drawdown','eod',pips,true],
  ['Max estimated floating drawdown','intraday',pips,true],
  ['Max closed-trade drawdown','closedTradeDD',pips],
  ['Drawdown including unrealized peaks','unrealizedPeakDD',pips],
  ['Max single-trade adverse move','floating',pips],
  ['Worst trading day','worstDay',signedPips],
  ['Trading days losing 200+ pips','daysLosing200'],
  ['Consecutive losing trades','lossStreak'],
  ['Consecutive losing days','losingDayStreak',null,true],
  ['Consecutive winning trades','winStreak'],
  ['Consecutive winning days','winningDayStreak']
];

function Performance() {
  const r=calendar2026;
  const risks=[
    ['Max end-of-day drawdown (EOD)',r.eod,'The biggest drop from a previous high using daily results grouped by trade entry date (IST). Your firm’s live EOD equity check may differ.'],
    ['Max estimated floating drawdown',r.intraday,'The deepest estimated drop from a previous closed-equity peak while trades were open, using reported trade extremes. Actual intraday losses can be larger.'],
    ['Biggest move against one trade',r.floating,'The furthest gold moved against any one setup before the trade closed.'],
    ['Worst trading day',r.worstDay,'The largest combined simulated loss grouped by trade entry date. Your actual daily loss limit may use a different reset or open equity.']
  ];
  return <section className={s.section} id="performance">
    <div className={s.label}>XAUUSD · Simulated backtest</div>
    <h2><em className={s.positivePips}>{calendar2026.net} net pips</em> in 2026</h2>
    <p>XAUUSD · {calendar2026.period} · {calendar2026.trades} trades</p>
    <a className={perf.reportDownload} href="/redwick/RedWick-Gold-Pulse-v1-2026-Performance.pdf" download="RedWick-Gold-Pulse-v1-2026-Performance.pdf">
      <span><strong>2026 performance report</strong><small>PDF · 3 MB</small></span>
      <b>Download PDF ↓</b>
    </a>
    <div className={s.report}>
      <h3 className={perf.summaryTitle}>2026 performance <span>{r.net} net pips</span></h3>
      <div className={s.stats}>{[[r.dayAccuracy,'Day accuracy'],[r.profitFactor,'Profit factor'],[r.trades,'Trades'],[r.winRate,'Trade accuracy']].map(([v,k])=>
        <div key={k}><small>{k}</small><strong>{v}</strong></div>)}</div>
      <MonthlyResults months={monthlyResults}/>
      <h3 className={perf.riskTitle}>Know the risk before you trade <span>2026 backtest</span></h3>
      <p className={perf.riskIntro}>A prop firm challenge is about protecting your trading buffer as well as growing it. Drawdown is how far trading equity falls from a previous high. Gold Pulse gives you clear chart levels to plan your risk, and these historical figures show how the strategy behaved during losing periods.</p>
      <dl className={perf.risks}>{risks.map(([label,value,detail])=>
        <div key={label}><dt>{label}</dt><dd>{value.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})} <span>pips</span></dd><dd>{detail}</dd></div>)}</dl>
      <div className={perf.riskExample}><strong>What does {r.eod.toFixed(2)} pips mean for your account?</strong><p>At an illustrative value of $1 per pip, the maximum EOD drawdown in this backtest was about ${Math.round(r.eod)}. Use this as an illustrative comparison with your remaining drawdown allowance. Dollar risk depends on position size and contract specifications. This test groups trades by entry date, and one trade crossed a weekend. Your firm measures live equity under its own rules. Future drawdowns may be larger.</p></div>
      <section className={perf.streakPanel} aria-labelledby="streak-heading">
        <h4 id="streak-heading">Be ready for winning and losing streaks</h4>
        <p className={perf.streakIntro}>How many profitable or losing days and trades occurred in a row? Here are the longest streaks in the 2026 backtest.</p>
        <dl className={perf.streaks}>
          {[
            ['Longest losing day streak',r.losingDayStreak,'days','Trading days with a net loss in a row','loss'],
            ['Longest losing trade streak',r.lossStreak,'trades','Losing trades in a row','loss'],
            ['Longest profitable day streak',r.winningDayStreak,'days','Trading days with a net profit in a row','win'],
            ['Longest winning trade streak',r.winStreak,'trades','Winning trades in a row','win']
          ].map(([label,count,unit,detail,outcome])=><div key={label} data-outcome={outcome}>
            <dt>{label}</dt>
            <dd><strong>{count}</strong> <span>{unit}</span></dd>
            <dd>{detail}</dd>
          </div>)}
        </dl>
        <p className={perf.streakNote}><strong>Why it matters for your prop firm challenge.</strong> Use the losing streaks to assess your position size against your firm’s loss limits. A break-even result ends a streak, and future streaks may be longer.</p>
      </section>
      <h3 className={perf.riskTitle}>Detailed performance <span>Last 12 months</span></h3>
      <table className={perf.comparison}>
        <thead><tr><th scope="col">Metric</th><th scope="col">Result</th></tr></thead>
        <tbody>{metrics.map(([label,key,format,highlight,source=lastTwelveMonths])=><tr key={key} data-highlight={Boolean(highlight)}>
          <th scope="row">{label}</th>
          <td data-positive={['netPips','grossProfit'].includes(key)} data-negative={['grossLoss','worstDay'].includes(key)}>{format?format(source[key]):source[key]}</td>
        </tr>)}</tbody>
      </table>
      <p>The rolling 12-month detailed table ends on 18 December 2026. Average holding time covers calendar 2026. The monthly breakdown starts on 1 January 2026, and the cumulative equity curve starts on 1 January 2025. These reported drawdowns are historical estimates. Actual floating losses can differ.</p>
      <strong className={s.warning}>{disclaimer}</strong>
    </div>
    <EquityCurve points={monthlyEquity} tradeCount={equityTradeCount}/>
    <p className={perf.source}>Source · Combined XAUUSD simulated backtest, January 2025 – December 2026. In these examples, 1 pip ≈ $1 at the illustrative position size. Actual dollar value per pip varies with trade size and broker specifications. The 2026 simulation used OANDA XAUUSD prices with zero commission and slippage. Spreads, fees, missed trades and fills can reduce real outcomes.</p>
    <aside className={s.riskNotice} aria-label="Trading risk disclosure">
      <strong>Trading risk &amp; historical performance</strong>
      <p>Gold Pulse is an educational charting tool. Gold trading involves the risk of significant losses. Historical backtests and Bar Replay are simulated. Individual trading outcomes and actual drawdowns can differ. {disclaimer} Always assess your own risk and prop firm rules.</p>
      <p id="india-risk"><strong>For residents of India.</strong> Charting access does not establish permission to trade or fund an overseas contract. Verify the exact product, platform and payment route before committing money. See the <a href="https://www.rbi.org.in/Scripts/FAQDisplay.aspx?Id=146" target="_blank" rel="noopener noreferrer">RBI forex guidance</a> and page 9 of the performance report.</p>
      <a href="/redwick/risk-disclaimer">Read the full risk disclosure ↗</a>
    </aside>
  </section>;
}

function AccessPricing() {
  return <fieldset className={s.offer}>
    <legend>Subscription plans</legend>
    <div className={s.switcher}>
      <label><input type="radio" name="billing" value="monthly"/>Monthly</label>
      <label><input type="radio" name="billing" value="yearly" defaultChecked/>Yearly</label>
    </div>
    <div className={s.month}>
      <div><del>₹4,999</del> <b>40% off</b></div>
      <strong>₹2,999</strong> / month
    </div>
    <div className={s.year}>
      <div><del>₹49,990</del> <b>40% off</b></div>
      <strong>₹29,990</strong> / year
    </div>
    <p className={s.compare}>Save ₹5,998 a year with yearly access. That’s 12 months for the price of 10 at ₹2,999 a month.</p>
    <ul>
      <li>All indicator updates</li>
      <li>Setup guide</li>
      <li>24/7 support</li>
      <li className={s.personal}>One-on-one guidance <b>Yearly only</b></li>
    </ul>
    <div className={s.month}><BuyPlan term="month" price="₹2,999"/></div>
    <div className={s.year}><BuyPlan term="year" price="₹29,990"/></div>
  </fieldset>;
}

function TrialOffer({url}) {
  return <section className={s.section} id="pricing">
    <div className={s.label}>Gold Pulse Indicator</div>
    <h2>Choose your <em>access.</em></h2>
    <p>Subscribe directly or try Gold Pulse for 10 days. The trial starts at activation and never renews.</p>
    {url && <a className={s.access} href={url} target="_blank" rel="noopener noreferrer">Start {trialLabel} · {trialPrice}</a>}
    <AccessPricing/>
    <p className={s.planNote}>All prices include applicable taxes. The ₹99 trial is a one-time payment.</p>
  </section>;
}

export default function Redwick() {
  const preview = process.env.VERCEL_ENV === 'preview';
  const ready = process.env.REDWICK_SALES_OPEN === 'true'
    && process.env.REDWICK_INDICATOR_READY === 'true'
    && Number(process.env.REDWICK_EARLY_PRICE_INR) === trial.price;
  const url = preview ? 'https://rzp.io/rzp/hDSKVhbT'
    : ready && paymentPage(process.env.REDWICK_TRIAL_INR_URL);
  const live = Boolean(url);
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
        <h1>RedWick <em>Gold Pulse Indicator</em></h1>
        <p><strong>Built for prop firm traders.</strong> See the entry, stop-loss and target for gold setups. Use the displayed levels to assess each setup against your own risk limits.</p>
        <a className={s.guideLink} href="#traders">Who is Gold Pulse for? <span aria-hidden="true">↓</span></a>
        <BacktestHighlight/>
        <small className={s.caution}>Simulated backtest with zero commission and slippage. {disclaimer} <a href="#india-risk">India risk guidance</a>.</small>
        {live ? <Access live={live} url={url}/> : <Waitlist/>}
      </section>
      <div className={s.showcase} id="replays">
        <div className={s.chartColumn}>
          <figure className={s.chart}>
            <div className={s.bar}>
              <strong><i>Au</i> XAUUSD <small>Historical replay</small></strong>
              <span className={s.tvBadge}>TradingView Bar Replay</span>
            </div>
            <a className={s.tvImage} href="/redwick/tradingview-replay.png" target="_blank" rel="noopener noreferrer"
              aria-label="Open full-size TradingView replay screenshot">
              <Image src="/redwick/tradingview-replay.png" width={2416} height={1142} alt="TradingView Bar Replay showing an XAUUSD buy at 3686.07 and target reached at 3706.07, with 200 pips gained."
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
            <div><b>See Gold Pulse on a real TradingView chart</b><p>Follow the marked entry and target. The 2026 backtest includes all 209 losing trades and 16 breakeven trades.</p></div>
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
      {live && <TrialOffer url={url}/>}
      <section className={s.split} id="faq">
        <div className={s.faqIntro}><div className={s.label}>Before you join</div><h2>Frequently asked questions</h2><a href="mailto:support@proplogai.com">support@proplogai.com ↗</a><div className={s.faqAction}><Access live={live} url={url} location="faq"/></div></div>
        <div>{questions.filter(([, ,scope])=>!live || scope!=='waitlist').map(([question,answer])=>
          <details key={question}><summary>{question}</summary><p>{answer}</p></details>)}</div>
      </section>
      <section id="community" className={s.community}>
        <div className={s.label}>Stay connected</div>
        <h2>Follow <em>RedWick</em></h2>
        <p>Get Gold Pulse news and trading content.</p>
        <div className={s.socialLinks}>
          {[
            ['YouTube','Trading videos and walkthroughs','https://www.youtube.com/@itsredwick'],
            ['Instagram','Reels and trading updates','https://www.instagram.com/itsredwick/'],
            ['Telegram','Gold Pulse news and updates','https://t.me/itsredwick'],
            ['Discord','RedWick community','https://discord.gg/RMn7A36Mj6'],
            ['PropLogAI','Trading journal','https://proplogai.com/']
          ].map(([label,detail,href])=><a key={label} href={href} target="_blank" rel="noopener noreferrer">
            <div><strong>{label}</strong><small>{detail}</small></div><span aria-hidden="true">↗</span>
          </a>)}
        </div>
      </section>
      <div className={s.final}><h2>{live?'Choose your Gold Pulse plan.':'Join the 10-day trial waitlist.'}</h2>
        <Access live={live} url={url} location="footer"/>
      </div>
      <footer><div><Brand/><span className={s.creator}>by PropLogAI</span></div><div className={s.policyLinks}>{policyLinks.map(({href,label})=><a key={href} href={href}>{label}</a>)}<a href="mailto:support@proplogai.com">Contact</a><AnalyticsPreferences/></div>
        <small>RedWick Gold Pulse Indicator is an educational charting tool. Trading involves risk of loss. {disclaimer}</small>
      </footer>
    </div>
  </main>;
}
