import { axisTicks, entry, exit, plotStyle, resultUsd, retest, travelFrames } from './debriefTrade.mjs';

const elapsed = retest.minute - entry.minute;
const result = new Intl.NumberFormat('en-US', {
  style: 'currency', currency: 'USD', maximumFractionDigits: 0, signDisplay: 'always',
}).format(resultUsd);

function Mark({ point, label, kind }) {
  return (
    <span className={'debrief-mark mark-' + kind} style={{ left: point.x + '%', top: point.y + '%' }}>
      <b>{label}</b>
    </span>
  );
}

export default function TradeDebrief() {
  return (
    <figure className="debrief" aria-labelledby="debrief-title">
      <figcaption className="debrief-heading">
        <span className="debrief-title" id="debrief-title"><i aria-hidden="true" />Trade journal</span>
      </figcaption>
      <div className="debrief-sheet" style={plotStyle}>
        <div className="debrief-summary">
          <div><span className="debrief-key">Instrument</span><strong>XAU<span>/</span>USD</strong></div>
          <div><span className="debrief-key">Trade result</span><strong className="debrief-gain">{result}</strong></div>
        </div>
        <fieldset className="debrief-switch">
          <legend className="sr-only">View this sample trade</legend>
          <input id="debrief-execution" className="sr-only" type="radio" name="debrief-view" value="execution" />
          <label htmlFor="debrief-execution">Execution</label>
          <input id="debrief-review" className="sr-only" type="radio" name="debrief-view" value="review" defaultChecked />
          <label htmlFor="debrief-review">Journal review</label>
        </fieldset>
        <div className="debrief-chart" aria-hidden="true">
          <div className="debrief-plot">
            <style>{travelFrames}</style>
            <div className="debrief-wait" />
            <div className="debrief-area" />
            <div className="debrief-ink" />
            <div className="debrief-price" />
            <div className="debrief-interval" />
            <div className="debrief-route" />
            <div className="debrief-sparks"><i /><i /><i /></div>
            <Mark point={entry} label="Entry" kind="entry" />
            <Mark point={retest} label="Retest" kind="retest" />
            <Mark point={exit} label="Exit" kind="exit" />
          </div>
          <div className="debrief-axis">
            {axisTicks.map(tick => <span key={tick.minute} style={{'--tick-at': tick.x + '%'}}>{tick.time}</span>)}
          </div>
        </div>
        <div className="debrief-note">
          <div className="debrief-execution-note">
            <span className="debrief-key">Execution log</span>
            <strong>Closed at {exit.time}.</strong>
            <p>Long from {entry.time}. The trade finished {result}.</p>
          </div>
          <div className="debrief-review-note">
            <span className="debrief-key"><em className="debrief-note-pin" aria-hidden="true" />Rulebook <i aria-hidden="true" /> Wait for the retest</span>
            <strong>{elapsed} minutes early.</strong>
            <p>Entered at {entry.time}. The retest came at {retest.time}.</p>
          </div>
        </div>
      </div>
    </figure>
  );
}
