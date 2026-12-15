'use client';

import { useState } from 'react';
import { recentRuleHistory } from '@/lib/rulebook-history.mjs';

const primaryLimits = [
  ['daily_loss_limit', 'Daily loss limit'],
  ['maximum_trades_per_day', 'Trades per day'],
  ['maximum_lot_contract_size', 'Max position size per trade'],
];
const secondaryLimits = [
  ['risk_per_trade', 'Risk per trade'],
  ['consecutive_loss_limit', 'Consecutive loss limit'],
];
const choices = {
  a_plus_only: 'A+ only', a_or_a_plus: 'A or A+', any_valid_setup: 'Any valid setup',
  avoid_news: 'Avoid news', trade_news: 'Trade news', no_rule: 'No news rule',
  stop_trading: 'Stop for the day', take_a_break: 'Take a break', review_first: 'Review the trade',
};
const dateFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });
const timeFormat = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' });

export function formatTradingDate(date) {
  return dateFormat.format(new Date(date + 'T12:00:00Z'));
}

function ruleValue(rule) {
  if (!rule) return 'Not set';
  if (!rule.enabled) return 'Off';
  const text = String(rule.value ?? '').trim();
  if (!text) return 'Enabled';
  if (choices[text]) return choices[text];
  if (rule.unit === '$') return '$' + text;
  if (rule.unit === '%') return text + '%';
  if (rule.unit === 'sessions') return text;
  return text + (rule.unit ? ' ' + rule.unit : '');
}

function ChangeList({ entries, titleFor }) {
  return <ol className="rb-changes">
    {entries.map((entry, i) => {
      const recorded = new Date(entry.recorded_at);
      return <li key={[entry.ruleId, entry.recorded_at, entry.effective_from, i].join('-')}>
        <div>
          <strong>{titleFor(entry.ruleKey, entry.title)}</strong>
          <p>{entry.accountId ? 'Account rule' : 'Global rule'} · {entry.scheduled ? 'Scheduled for ' : 'Effective from '}
            <time dateTime={entry.effective_from}>{formatTradingDate(entry.effective_from)}</time>
          </p>
          <p>{entry.legacy ? 'First known record' : 'Recorded'}{Number.isFinite(recorded.getTime()) ? ' · ' + timeFormat.format(recorded) + ' IST' : ''}</p>
        </div>
        <span className="rb-change-value">{ruleValue(entry)}</span>
      </li>;
    })}
  </ol>;
}

export function RuleHistory({ history, titleFor }) {
  const [recent, setRecent] = useState(false);
  const entries = recent ? recentRuleHistory(history) : history;
  return <section className="ws-panel rb-history">
    <div className="rb-section-head">
      <h2>Rule history</h2>
      {history.length > 0 && <div className="rb-period" role="group" aria-label="History period">
        <button type="button" aria-pressed={!recent} onClick={() => setRecent(false)}>All changes</button>
        <button type="button" aria-pressed={recent} onClick={() => setRecent(true)}>Last 3 months</button>
      </div>}
    </div>
    {entries.length ? <ChangeList entries={entries} titleFor={titleFor} /> :
      <p className="rb-muted">{history.length ? 'No changes recorded in the last three months.' : 'Saved rules and their effective dates will appear here.'}</p>}
  </section>;
}

export default function RulebookOverview({ book, accountName, titleFor, onEditLimit, onHistory }) {
  const { current, history, scheduled } = book;
  const hasCurrent = Object.keys(current).length > 0;
  const additional = secondaryLimits.filter(([key]) => current[key]);
  const commitments = Object.values(current).filter(rule => rule.enabled &&
    ['behavior', 'condition', 'custom', 'response'].includes(rule.category));
  const scope = accountName || 'all accounts';
  return <div className="rb-overview">
    {hasCurrent ? <section className="rb-limits" aria-labelledby="rb-today-limits">
      <div className="rb-section-head">
        <h2 id="rb-today-limits">Today’s limits</h2>
      </div>
      <dl className="rb-values">
        {primaryLimits.map(([key, label]) => {
          const rule = current[key];
          const numeric = rule?.enabled && String(rule.value ?? '').trim() !== '';
          const unit = numeric && !['$', '%'].includes(rule.unit) ? rule.unit : '';
          return <div key={key}>
            <dt>{label}</dt>
            <dd className={numeric ? '' : 'rb-unset'}>{unit ? String(rule.value) : ruleValue(rule)}
              {unit && <small> {unit}</small>}
            </dd>
            {rule && <span className="rb-source">{rule.account_id ? 'Account rule' : 'Global rule'}</span>}
          </div>;
        })}
      </dl>
      {additional.length > 0 && <dl className="rb-additional">{additional.map(([key, label]) => <div key={key}><dt>{label}</dt><dd>{ruleValue(current[key])}</dd></div>)}</dl>}
    </section> : <section className="ws-panel rb-empty">
      <h2>{scheduled.length ? 'Your first rule is scheduled' : 'Set your first trading limit'}</h2>
      <p className="rb-muted">{scheduled.length
        ? 'Your first saved limit or rule takes effect on ' + formatTradingDate(scheduled[0].effective_from) + '.'
        : 'Choose the daily loss limit, trade count or position size you want to follow.'}</p>
      <button type="button" className="ws-primary" onClick={onEditLimit}>{scheduled.length ? 'Edit rules' : 'Set a limit'} <span aria-hidden="true">↗</span></button>
    </section>}

    {scheduled.length > 0 && <section className="ws-panel rb-upcoming">
      <h2>Scheduled changes</h2>
      <ul>{scheduled.map(rule => <li key={rule.id + '-' + rule.effective_from}>
        <time dateTime={rule.effective_from}>{formatTradingDate(rule.effective_from)}</time>
        <div><strong>{titleFor(rule.rule_key, rule.title)}</strong><p className="rb-muted">{rule.account_id ? scope : 'Global rule'}</p></div>
        <span className="rb-change-value">{ruleValue(rule)}</span>
      </li>)}</ul>
    </section>}

    {commitments.length > 0 && <section className="ws-panel rb-commitments">
      <h2>Trading commitments</h2>
      <ul>{commitments.map(rule => <li key={rule.rule_key}>
        <strong>{titleFor(rule.rule_key, rule.title)}</strong>
        <p className="rb-muted">{rule.value ? ruleValue(rule) : rule.guidance}</p>
      </li>)}</ul>
    </section>}

    {history.length > 0 && <section className="ws-panel rb-history">
      <div className="rb-section-head"><h2>Latest changes</h2>
        <button type="button" className="rb-link" onClick={onHistory}>View history <span aria-hidden="true">→</span></button>
      </div>
      <ChangeList entries={history.slice(0, 2)} titleFor={titleFor} />
    </section>}
  </div>;
}
