import SessionWalkthrough from '../SessionWalkthrough';
import { demoJournal as demo, demoTrades } from '../demoJournal.mjs';

const followUps = demoTrades.filter(trade => trade.afterLoss);
const reentryIndex = demoTrades.indexOf(followUps[0]);
const reentry = demoTrades[reentryIndex];
const previous = demoTrades[reentryIndex - 1];
const tradeDate = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }).format(new Date(reentry.trade_date));
const signedDollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0, signDisplay: 'always' });
const chapters = [
  { label: 'Log the re-entry', short: 'Log', copy: 'Two trades in the same session. Record the result and whether the setup was there when you clicked.' },
  { label: 'Find the repeat', short: 'Review', copy: 'Pull up every trade taken after a loss. Check the setup and position size on each one.' },
  { label: 'Set the next rule', short: 'Prepare', copy: 'Take one question from Propol into the next session. Write down what would qualify you to enter again.' },
];

function TradeReceipt() {
  return (
    <div className="session-receipts">
      {[previous, reentry].map((trade, i) => (
        <div key={i} className={'session-receipt ' + (i ? 'receipt-next' : 'receipt-first')}>
          <span className="receipt-label">{i ? 'Re-entry' : 'First trade'}</span>
          <strong>{signedDollars.format(trade.pnl)}</strong>
          <span className="receipt-check"><i aria-hidden="true">{trade.keptSetup ? '✓' : '×'}</i>{trade.keptSetup ? 'Setup followed' : 'Setup missed'}</span>
        </div>
      ))}
    </div>
  );
}

function PatternGrid() {
  return (
    <div className="pattern-readout">
      <div className="pattern-score"><strong>{demo.checked}<small>/{demo.followUps}</small></strong><span>followed both rules</span></div>
      <div className="pattern-marks" aria-hidden="true">
        {followUps.map((trade, i) => <i key={i} className={trade.keptSetup && trade.keptSize ? 'rule-kept' : 'rule-missed'} />)}
      </div>
    </div>
  );
}

function FocusNote() {
  return (
    <div className="focus-note">
      <span className="note-date"><i aria-hidden="true">✦</i> Propol · next-session focus</span>
      <blockquote>“What would make this a valid re-entry?”</blockquote>
      <div className="note-hand"><span aria-hidden="true">↳</span> I’ll write down the trigger before I enter again.</div>
    </div>
  );
}

export default function SolutionSection() {
  return (
    <SessionWalkthrough chapters={chapters}>
      <div className="session-panel" data-scene="entry">
        <div className="session-window-bar"><span><i />Trade journal</span><small>{tradeDate}</small></div>
        <div className="session-art"><TradeReceipt /></div>
        <div className="session-readout"><b>The second trade closed green.</b><p>The trader recorded a missed setup on that winning entry.</p></div>
      </div>
      <div className="session-panel" data-scene="pattern">
        <div className="session-window-bar"><span><i />Discipline analytics</span><small>{demo.period}</small></div>
        <div className="session-art"><PatternGrid /></div>
        <div className="session-readout"><b>{demo.followUps - demo.checked} re-entries deserve a closer look.</b><p>Each square is one follow-up. The striped squares missed the setup, the size rule, or both.</p></div>
      </div>
      <div className="session-panel" data-scene="rule">
        <div className="session-window-bar"><span><i />Coach notebook</span><small>{demo.period}</small></div>
        <div className="session-art"><FocusNote /></div>
        <div className="session-readout"><b>Give the next review something to check.</b><p>After the next session, open the journal and see whether the trigger was written down.</p></div>
      </div>
    </SessionWalkthrough>
  );
}
