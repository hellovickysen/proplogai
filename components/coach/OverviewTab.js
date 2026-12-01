'use client';

import HeroCard from './HeroCard';
import { fmtMoney, pnlResult } from '@/lib/stats';
import { reportScore, reviewDate, reviewDimensions, scoreValue } from '@/lib/coach-review.mjs';

function Change({ value, previous }) {
  if (value == null || previous == null) return null;
  const delta = Math.round((value - previous) * 10) / 10;
  const tone = delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat';
  return <span className={'coach-change ' + tone}>{delta === 0 ? 'Unchanged' : (delta > 0 ? '+' : '−') + Math.abs(delta) + ' pts'} vs previous review</span>;
}

function ReviewScores({ reports }) {
  const [latest, previous] = reports;
  const score = reportScore(latest);
  if (score === null) return null;
  const history = [...reports].reverse().filter(item => reportScore(item) !== null);
  const scores = latest.mistakes?.scores || {};
  const dimensions = Object.entries(reviewDimensions).filter(([key]) => scoreValue(scores[key]) !== null);
  return <section className="ws-panel coach-score">
    <h2>Review score</h2>
    <p className="coach-score-value">{score}<small> / 100</small></p>
    <Change value={score} previous={reportScore(previous)} />
    {history.length > 1 && <ol className="coach-history" aria-label="Scores from earliest to latest review">
      {history.map(item => <li key={item.id} title={reviewDate(item.created_at) + ' · ' + reportScore(item) + ' out of 100'}>
        <i aria-hidden="true" style={{height: Math.max(3, reportScore(item) * .35) + 'px'}} />
        <span className="sr-only">{reviewDate(item.created_at)} — </span>{reportScore(item)}
      </li>)}
    </ol>}
    {dimensions.length > 0 && <details className="coach-score-detail"><summary>Score breakdown</summary>
      <dl>{dimensions.map(([key, label]) => <div key={key}><dt>{label}</dt>
        <dd>{scoreValue(scores[key])}<span className="sr-only"> out of 100</span>
          <Change value={scoreValue(scores[key])} previous={scoreValue(previous?.mistakes?.scores?.[key])} /></dd></div>)}</dl>
    </details>}
  </section>;
}

function JournalPatterns({ persona, streaks, sessions, tradeCount }) {
  if (!tradeCount) return null;
  const facts = [];
  if (persona?.adherencePct != null) facts.push(['Setup followed', persona.adherencePct + '%', 'Of trades with a setup check']);
  if (persona?.mainEmotion) facts.push(['Most logged emotion', persona.mainEmotion, 'From your journal tags']);
  if (persona?.commonMistake) facts.push(['Recurring mistake', persona.commonMistake, 'From your entries']);
  return <section className="ws-panel coach-patterns">
    <div className="coach-section-head"><h2>From your journal</h2>
      <span className="coach-meta">Latest {Math.min(tradeCount, 200)} {tradeCount === 1 ? 'trade' : 'trades'}</span>
    </div>
    {facts.length > 0 && <dl className="coach-facts">{facts.map(([label, value, source]) => <div key={label}>
      <dt>{label}</dt><dd>{value}</dd><span>{source}</span>
    </div>)}</dl>}
    {sessions.length > 0 && <details className="coach-streaks"><summary>Session results</summary>
      <table className="coach-sessions"><thead><tr><th scope="col">Session</th><th scope="col">Trades</th>
        <th scope="col">Win rate</th><th scope="col">Net P&amp;L</th></tr></thead>
        <tbody>{sessions.map(session => <tr key={session.name}><th scope="row">{session.name}</th><td>{session.count}</td>
          <td>{session.winRate}%</td><td className={pnlResult(session.net).text}>{fmtMoney(session.net)}</td></tr>)}</tbody>
      </table>
    </details>}
    <details className="coach-streaks"><summary>Trading streaks</summary><dl>
      {[['logging', 'Logging'], ['discipline', 'Discipline'], ['profit', 'Profit']].map(([key, label]) => <div key={key}>
        <dt>{label}</dt><dd>{streaks[key].current} days <small>Best {streaks[key].best}</small></dd>
      </div>)}
    </dl>{persona?.revengeDays > 0 && <p className="coach-muted">Trading days flagged for a re-entry after consecutive losses · {persona.revengeDays}</p>}</details>
  </section>;
}

export default function OverviewTab({ reports, persona, streaks, sessions, tradeCount, ...actions }) {
  const hasScore = reportScore(reports[0]) !== null;
  return <div className="coach-overview">
    <div className={hasScore ? 'coach-lead with-score' : 'coach-lead'}>
      <HeroCard report={reports[0]} tradeCount={tradeCount} {...actions} />
      {hasScore && <ReviewScores reports={reports} />}
    </div>
    <JournalPatterns persona={persona} streaks={streaks} sessions={sessions} tradeCount={tradeCount} />
  </div>;
}
