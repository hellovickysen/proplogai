import Link from 'next/link';
import ProductFrame from '../ProductFrame';
import { demoJournal as demo, money } from '../demoJournal.mjs';

const steps = [
  {
    id: 'expense-tracker', feature: 'Prop firm expense tracker', heading: 'What did you actually keep?',
    copy: 'Start with the challenge fee. Add activations, renewals and payouts to see what each firm has cost you and how much you’ve earned back.',
    next: 'Open the trade journal',
    screen: { title: 'Prop Expenses', scope: 'All firms', image: 'expenses.webp', width: 960, height: 463, tone: 'violet',
      alt: 'Sample expense tracker for two prop firms.', detail: 'Payouts less fees across both firms equal ' + money(demo.firmNet) + '.',
      stats: [['Fees paid', money(demo.fees)], ['Payouts received', money(demo.payouts)]] },
  },
  {
    id: 'dashboard', feature: 'Trade dashboard', heading: 'Give each trade a place in the story.',
    copy: 'Log the setup, result and how you felt while you still remember the entry. Watch those individual decisions build the equity curve for your account.',
    next: 'Look inside the rule checks',
    screen: { title: 'Dashboard', scope: 'Equity curve', image: 'equity.webp', width: 760, height: 333, chart: true,
      alt: 'Sample equity curve showing cumulative P&L across January sessions.', detail: 'Cumulative trading P&L from the logged trades.',
      stats: [['Net trading P&L', money(demo.netTrading)], ['Completed trades', demo.trades]] },
  },
  {
    id: 'discipline', feature: 'AI Analytics', heading: 'Catch a rule slipping.',
    copy: 'A winning trade can still break your plan. Review the trades taken after a loss and see how often you kept both your setup and your position size.',
    next: 'Read the coach’s focus',
    screen: { title: 'AI Analytics', scope: demo.period, image: 'analytics.webp', width: 960, height: 363, tone: 'violet',
      alt: 'Sample discipline analytics for same-day re-entries after a loss in January 2027.',
      detail: demo.checked + ' of ' + demo.followUps + ' follow-ups met both the setup and position-size checks.',
      stats: [['Post-loss discipline', demo.postLoss + '%'], ['Reviewable re-entries', demo.followUps]] },
  },
  {
    id: 'propol-coach', feature: 'Propol AI Coach', heading: 'Bring one question to tomorrow.',
    copy: 'Open the review alongside your trade notes. Propol connects a repeated decision to the entries behind it, so you have one concrete habit to check next session.',
    next: 'Find the session',
    screen: { title: 'Propol Coach', scope: 'Next-session focus', image: 'coach.webp', width: 860, height: 207, tone: 'violet',
      alt: 'Example coaching note on writing down the entry trigger after a loss.', detail: 'A coaching prompt based on the trader’s re-entries.' },
  },
  {
    id: 'trading-calendar', feature: 'P&L Calendar', heading: 'Go back to the day it happened.',
    copy: 'Pick a day on the calendar to revisit the trades and notes behind its total. Line up your sessions by week and see where the same decision crept back in.',
    next: 'See the milestones',
    screen: { title: 'P&L Calendar', scope: 'May', image: 'calendar.webp', width: 960, height: 815, tone: 'mint', compact: true,
      alt: 'Sample May calendar with daily P&L and weekly totals.', detail: 'Winning and losing sessions, with a total for each week of May.' },
  },
  {
    id: 'trophy-wall', feature: 'Certificates & Trophy Wall', heading: 'Keep the moment you earned it.',
    copy: 'File the challenge pass, funded certificate and payout together. Choose the milestones you want to share on your trader profile as the story grows.',
    next: 'Compare the plans',
    screen: { title: 'Trophy Wall', scope: 'Sample collection', image: 'trophies.webp', width: 1040, height: 487, tone: 'mint',
      alt: 'Four sample certificates including a challenge pass, a funded account and two payouts.', detail: 'A challenge pass, a funded account and two payout milestones.' },
  },
];

export default function ShowcaseSection() {
  return (
    <section id="product-flow" className="product-flow" tabIndex={-1} aria-labelledby="flow-heading">
      <div className="flow-inner">
        <header className="flow-intro">
          <span className="story-kicker"><i />The product tour</span>
          <h2 id="flow-heading">Your trading story,<br /><em>from first fee to payout.</em></h2>
          <p>Follow a sample account through the decisions, the costs and the certificates that come with trading a prop challenge.</p>
          <Link className="flow-signup" href="/login?mode=signup">Start my free journal <span aria-hidden="true">↗</span></Link>
        </header>
        <ol className="flow-list">
          {steps.map((step, i) => (
            <li id={step.id} key={step.id} className="flow-step">
              <div className="flow-row">
                <div className="flow-copy" data-reveal>
                  <div className="flow-label"><span>{'0' + (i + 1)}</span>{step.feature}</div>
                  <h3>{step.heading}</h3>
                  <p>{step.copy}</p>
                  <a href={'#' + (steps[i + 1]?.id || 'pricing')}>{step.next} <span aria-hidden="true">↘</span></a>
                </div>
                <ProductFrame {...step.screen} />
              </div>
              {i < steps.length - 1 && <div className="flow-connector" aria-hidden="true"><i /></div>}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
