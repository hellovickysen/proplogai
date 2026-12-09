import BundlePreview from './BundlePreview';
import MonthlyResults from './MonthlyResults';
import Image from 'next/image';
import Countdown from './Countdown';
import Chart from './Chart';
import Waitlist from './Waitlist';
import historyData from './history.json';
import s from './redwick.module.css';

const title = 'RedWick Hybrid V1.7 — Gold Trading Indicator | PropLogAI';
const description = 'Replay XAUUSD setups from the Asian and New York sessions. Compare the 7-day trial and lifetime RedWick indicator bundle.';
export const metadata = {
  title, description, alternates: { canonical: '/redwick' },
  openGraph: { title, description, url: '/redwick', type: 'website' },
  twitter: { card: 'summary', title, description },
};

const lessons = [
  ['Gold trading fundamentals', 'Read a one-minute gold chart, calculate pip value and practise on a demo account.'],
  ['Prop firm rules', 'Turn daily loss limits, total drawdown and consistency rules into a checklist for your chosen firm.'],
  ['Trading with RedWick', 'Set up Hybrid V1.7 on TradingView and walk through entries, stops and targets in both sessions.'],
  ['Position sizing and risk', 'Estimate risk before entering a trade and decide when to stop for the day.'],
  ['Your weekly trade review', 'Record trades and screenshots in PropLogAI, then look for recurring mistakes by session.'],
  ['Preparing for a payout', 'Check your firm’s eligibility criteria, minimum trading days and documentation before requesting a payout.'],
];
const questions = [
  ['Which charts does RedWick support?', 'Hybrid V1.7 is designed for standard one-minute XAUUSD candles on TradingView during the Asian and New York sessions. You will need a TradingView account. Third-party subscriptions and prop firm challenge fees are separate.'],
  ['What happens after the seven-day trial?', 'Trial access to the indicator and PropLogAI Elite ends seven days after activation. You won’t be charged again. The lifetime bundle is a separate purchase.'],
  ['What does lifetime access cover?', 'You keep the RedWick indicator, future indicator updates and the course. The included PropLogAI Elite membership expires after 12 months. You can renew it separately if you choose.'],
  ['How do I receive access?', 'At checkout, provide your PropLogAI email and TradingView username. After payment verification, you’ll receive setup instructions by email. Bundle buyers also receive the private community invitation and booking instructions for three one-on-one sessions of 30 minutes each.'],
  ['What language is the course taught in?', 'The course is taught in Hinglish, with trading terms explained in Hindi and English.'],
  ['Can RedWick guarantee a payout?', 'No. You can lose money trading. Passing a challenge or receiving a payout depends on your results and your firm’s rules.'],
  ['What is the refund policy?', 'Request a full refund before activation. After activation, a change of mind or trading loss does not qualify for a refund. For duplicate payments, incorrect charges or missing access, email support@proplogai.com with your payment ID. If we cannot resolve the issue, we’ll refund the affected purchase. Your statutory rights remain unaffected.'],
];

function Brand() {
  return <span className={s.brand}>
    <Image src="/redwick/logo.png" alt="" width={52} height={52} />
    <span>RED<b>WICK</b></span>
  </span>;
}

function paymentPage(value) {
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' && ['rzp.io','rzp.io.in','pages.razorpay.com','razorpay.com'].includes(url.hostname)
      && !url.username && !url.password && url.pathname.length > 1) return url.href;
  } catch { /* Unconfigured offers stay in preview mode. */ }
}

function Offer({trial=false, url}) {
  const price = trial ? '₹99' : '₹19,999';
  const name = trial ? '7-day trial' : 'Lifetime bundle';
  return <article className={trial?s.trial:s.bundle} id={trial?'trial':'bundle'}>
    <div><h3>{name}</h3>{!trial && <small>Early access</small>}</div>
    {url ? <><strong>{price}</strong><span>one-time</span></> :
      <div className={s.locked}>
        <span aria-hidden="true">₹•••••</span>
        <small><svg width="14" height="16" viewBox="0 0 16 18" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><rect x="2" y="8" width="12" height="9" rx="2"/><path d="M4 8V5a4 4 0 0 1 8 0v3M8 11v3"/></svg>Price revealed at launch</small>
      </div>}
    {trial ? <p>Try the indicator and PropLogAI Elite for 7 days. No course or coaching.</p> :
      <ul><li>Lifetime indicator access &amp; updates</li><li>Lifetime prop firm readiness course</li><li>One year of PropLogAI Elite included</li><li>Private community access</li><li>3 personal 1-on-1 sessions, 30 minutes each</li></ul>}
    <a href={url || '#waitlist'}>
      {url ? 'Pay '+price+' via Razorpay' : 'Join the waitlist'} <span aria-hidden="true">↗</span>
    </a>
  </article>;
}

function Performance() {
  const { curve } = historyData;
  const min = Math.min(...curve), max = Math.max(...curve);
  const path = curve.map((value,i)=> (i?'L':'M')+(i*2)+' '+(220-200*(value-min)/(max-min)).toFixed(1)).join('');
  return <section className={s.section} id="performance">
    <div className={s.label}>Hybrid V1.7 · 12-month backtest · 450 trades</div>
    <h2><em>11 profitable months</em> in a row</h2>
    <p>Asian and New York sessions combined · 3 Dec 2025 – 3 Dec 2026</p>
    <MonthlyResults months={historyData.months}/>
    <small className={s.context}>Every full month from January to November 2026 finished positive. Both partial Decembers (*) finished negative.</small>
    <div className={s.report}>
      <div className={s.stats}>{[['+11,814.63','Net pips'],['1.65','Profit factor'],['42.44%','Win rate'],['696.30','Max closed drawdown (pips)']].map(([v,k])=><div key={k}><small>{k}</small><strong>{v}</strong></div>)}</div>
      <svg viewBox="0 0 900 240" role="img" aria-label="Cumulative backtest pips by closed trade, from zero to 11,814.63">
        <defs><linearGradient id="area" x2="0" y2="1"><stop stopColor="#f1bc61" stopOpacity=".27"/><stop offset="1" stopColor="#f1bc61" stopOpacity="0"/></linearGradient></defs>
        {[20,70,120,170,220].map(y=><path key={y} d={`M0 ${y}H900`} stroke="#ffffff17"/>)}
        <path d={path+'V240H0Z'} fill="url(#area)"/><path d={path} fill="none" stroke="#f7c677" strokeWidth="2.2"/>
      </svg>
      <div className={s.axis}><span>Trade 1</span><span>Cumulative pips by trade</span><span>Trade 450</span></div>
      <div className={s.sides}><span>Buy trades <b>+4,250.39 pips</b></span><span>Sell trades <b>+7,564.24 pips</b></span></div>
      <p>191 wins, 259 losses and a longest losing streak of 7 trades. This simulated backtest used zero commission and helped select the strategy. One pip equals a $0.10 move in gold. Live prices, trading costs and fills can change results. Past performance does not guarantee future returns.</p>
    </div>
  </section>;
}

function Accordion({items,course=false}) {
  return <div>{items.map(([name,answer],i)=><details key={name} open={course && i===0}>
    <summary>{course && <span>0{i+1}</span>}{name}</summary>
    <p id={!course && i===items.length-1?'refund':undefined}>{answer}</p>
  </details>)}</div>;
}

export default function Redwick() {
  const ready = process.env.REDWICK_COURSE_READY === 'true';
  const live = process.env.REDWICK_SALES_OPEN === 'true';
  const trial = live && paymentPage(process.env.REDWICK_TRIAL_URL);
  const bundle = live && ready && paymentPage(process.env.REDWICK_BUNDLE_URL);
  return <main className={s.page}>
    <header><div className={s.wrap}>
      <div className={s.identity}><Brand/><span>by PropLogAI</span></div>
      <nav><a href="#indicator">Indicator</a><a href="#performance">Backtest</a><a href="#included">Bundle</a><a href="#course">Course</a><a href="#faq">FAQ</a></nav>
      <a className={s.access} href="#waitlist">Join the waitlist</a>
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
        <h1>RedWick <em>Hybrid V1.7</em></h1>
        <p>Plan your gold trades for the Asian and New York sessions. See entry, stop-loss and target levels directly on your chart.</p>
        <a className={s.highlight} href="#performance"><b>11 straight profitable months</b><span>Jan–Nov 2026 · Backtest ↓</span></a>
        <Waitlist/>
      </section>
      <div className={s.showcase}>
        <div>
          <Chart/>
          <div className={s.caption}>
            <div><b>Two selected winning trades</b><p>Replay an Asian buy and a New York sell. The full backtest includes all 259 losses.</p></div>
            <a href="#performance">All 450 trades ↓</a>
          </div>
        </div>
        <div id="plans" className={s.plans}>
          <Offer url={bundle}/><Offer trial url={trial}/>
          <small>No automatic renewals · <a href="#refund">Refund policy</a></small>
        </div>
      </div>
      <BundlePreview trade={historyData.examples[0]} modules={lessons.map(([title])=>title)} ready={ready}/>
      <Performance/>
      <section className={s.split} id="course">
        <div><div className={s.label}>{ready ? 'Course curriculum' : 'Planned course curriculum'} · 6 modules</div><h2>From your first chart to a payout request.</h2>
          <p>Learn the prop firm rules in Hinglish, practise with RedWick and review your journal with a mentor in three 30-minute one-to-one sessions.</p>
          {!ready && <small>Course in production · Available with the bundle at launch</small>}
        </div>
        <Accordion items={lessons} course/>
      </section>
      <section className={s.split} id="faq">
        <div><div className={s.label}>Before you join</div><h2>Frequently asked questions</h2><a href="mailto:support@proplogai.com">support@proplogai.com ↗</a></div>
        <Accordion items={questions}/>
      </section>
      <div className={s.final}><h2>Join early for a launch discount.</h2>
        <a className={s.access} href="#waitlist">Join the waitlist</a>
      </div>
      <footer><Brand/><div><a href="/terms">Terms</a><a href="/privacy">Privacy</a><a href="/contact">Contact</a></div>
        <small>RedWick provides educational tools. Trading involves risk of loss. We do not provide investment advice, brokerage services, funded accounts or guaranteed payouts.</small>
      </footer>
    </div>
  </main>;
}
