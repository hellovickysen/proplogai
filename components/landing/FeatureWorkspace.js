import { Fragment } from 'react';
import { featureStages } from './LandingData';
import { demoJournal as demo, demoRuleSessions, demoTrades, money } from './demoJournal.mjs';

const journalDate = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const shortDate = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
const weekday = new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'UTC' });
const wholeDollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0, signDisplay: 'exceptZero' });
const week = demoRuleSessions
  .filter(({ date }) => date >= demo.month + '-11' && date <= demo.month + '-15')
  .map(({ date }) => {
    const trades = demoTrades.filter(trade => trade.trade_date === date);
    return { date, trades, total: trades.reduce((sum, trade) => sum + trade.pnl, 0) };
  });
const entryDay = week[0];
const signedMoney = value => (value > 0 ? '+' : '') + money(value);

function JournalExample({ title, period, children, totalLabel, total }) {
  return (
    <figure className="desk-example">
      <figcaption className="session-window-bar">
        <span><i aria-hidden="true" />{title}</span><small>Fictional journal</small>
      </figcaption>
      <div className="desk-example-body">
        <p className="desk-period">{period}</p>
        {children}
        <div className="desk-total"><span>{totalLabel}</span><strong data-loss={total < 0}>{signedMoney(total)}</strong></div>
      </div>
    </figure>
  );
}

function TradeLog() {
  return (
    <JournalExample title="Trade log" period={journalDate.format(new Date(entryDay.date))} totalLabel="Session P&L" total={entryDay.total}>
      <table className="desk-trades" aria-label="Trades in the fictional session">
        <thead><tr><th scope="col">Entry</th><th scope="col">Setup</th><th scope="col">P&L</th></tr></thead>
        <tbody>{entryDay.trades.map((trade, i) => (
          <tr key={i}>
            <th scope="row">{i + 1}</th>
            <td><i className="setup-mark" data-kept={trade.keptSetup} aria-hidden="true" />{trade.keptSetup ? 'Followed' : 'Missed'}</td>
            <td data-loss={trade.pnl < 0}>{signedMoney(trade.pnl)}</td>
          </tr>
        ))}</tbody>
      </table>
    </JournalExample>
  );
}

function SessionCalendar() {
  return (
    <JournalExample title="P&L calendar" period={'Week of ' + journalDate.format(new Date(week[0].date))}
      totalLabel={shortDate.format(new Date(entryDay.date)) + ' · ' + entryDay.trades.length + ' trades'} total={entryDay.total}>
      <ol className="desk-week" role="list" aria-label="Daily trading P&L">
        {week.map(day => (
          <li key={day.date} data-selected={day.date === entryDay.date}>
            <time dateTime={day.date}><span>{weekday.format(new Date(day.date))}</span><b>{Number(day.date.slice(-2))}</b></time>
            <small data-loss={day.total < 0}>{wholeDollars.format(day.total)}</small>
          </li>
        ))}
      </ol>
    </JournalExample>
  );
}

function ChallengeLedger() {
  return (
    <JournalExample title="Prop firm ledger" period={demo.period} totalLabel="After fees" total={demo.firmNet}>
      <dl className="desk-ledger">
        <div><dt>Challenge and account fees</dt><dd data-loss="true">{signedMoney(-demo.fees)}</dd></div>
        <div><dt>Payouts received</dt><dd>{signedMoney(demo.payouts)}</dd></div>
      </dl>
    </JournalExample>
  );
}

const examples = { log: TradeLog, review: SessionCalendar, track: ChallengeLedger };
const liveCount = featureStages.reduce((count, stage) => count + stage.features.length, 0);

export default function FeatureWorkspace() {
  return (
    <section id="features" className="feature-workspace" aria-labelledby="features-heading">
      <div className="workspace-inner">
        <header className="workspace-heading" data-reveal>
          <div>
            <span className="story-kicker"><i aria-hidden="true" />{liveCount} live journal features</span>
            <h2 id="features-heading">Build a routine for your <em>next challenge.</em></h2>
          </div>
          <a href="#pricing">Compare plans <span aria-hidden="true">↓</span></a>
        </header>

        <fieldset className="feature-desk">
          <legend className="sr-only">Choose a trading stage</legend>
          <div className="desk-layout">
            {featureStages.map((stage, i) => (
              <Fragment key={stage.id}>
                <input type="radio" className="desk-radio sr-only" name="trading-stage" id={'choose-' + stage.id}
                  aria-controls={'features-' + stage.id} value={stage.id} defaultChecked={i === 0} />
                <label className="desk-choice" htmlFor={'choose-' + stage.id}>
                  <span>{stage.action}<span className="desk-choice-subject"> {stage.subject}</span></span>
                </label>
              </Fragment>
            ))}
            {featureStages.map(stage => {
              const Example = examples[stage.id];
              return (
                <section key={stage.id} id={'features-' + stage.id} className="desk-panel" aria-labelledby={'question-' + stage.id}>
                  <h3 className="desk-question" id={'question-' + stage.id}>{stage.heading}</h3>
                  <Example />
                  <dl className="desk-tools">{stage.features.map(([name, description]) => (
                    <div key={name}><dt>{name}</dt><dd>{description}</dd></div>
                  ))}</dl>
                </section>
              );
            })}
          </div>
        </fieldset>
      </div>
    </section>
  );
}
