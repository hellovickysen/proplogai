"use client";

import { useMemo, useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { saveDisciplineRule } from '@/app/dashboard/rulebook/discipline-actions';
import { RULEBOOK_DEFAULT_LIMITS } from '@/lib/rulebook-default-limits.mjs';
import { rulebookDate, rulebookForDate } from '@/lib/rulebook-history.mjs';
import WorkspaceParticles from '@/components/dashboard/WorkspaceParticles';
import RulebookOverview, { RuleHistory, formatTradingDate } from './RulebookOverview';
import './rulebook.css';

function todayLocal() { return rulebookDate(); }

const NON_NEGOTIABLES = [
  { key: 'daily_loss_limit', title: 'Daily Loss Limit', type: 'daily_loss_limit', value: RULEBOOK_DEFAULT_LIMITS.daily_loss_limit, unit: '$', detail: 'When I reach it, I stop trading.' },
  { key: 'risk_per_trade', title: 'Risk Per Trade', type: 'risk_per_trade', value: '100', unit: '$', detail: 'This is my maximum planned loss for a trade.', units: ['$', '%'] },
  { key: 'maximum_lot_contract_size', title: 'Maximum Lot / Contract Size', type: 'max_position_size', value: RULEBOOK_DEFAULT_LIMITS.maximum_lot_contract_size, unit: 'lot / contract', detail: '', hint: 'The largest position you will open on a single trade.' },
  { key: 'maximum_trades_per_day', title: 'Maximum Trades Per Day', type: 'max_trades_per_day', value: '2', unit: 'trades', detail: '', hint: 'The most trades you will take in one trading day.' },
  { key: 'consecutive_loss_limit', title: 'Consecutive Loss Limit', type: 'consecutive_losses', value: '2', unit: 'losses', detail: 'After reaching this limit, I stop trading for the day.' },
];

const BEHAVIORS = [
  { key: 'no_revenge_trading', title: 'No Revenge Trading', description: 'I will not increase my risk to recover a loss.' },
  { key: 'no_fomo_entries', title: 'No FOMO Entries', description: 'If I miss my setup, I will not chase the trade.' },
  { key: 'never_move_stop_loss', title: 'Never Move Stop Loss', description: 'I will not move my stop farther away after entering a trade.' },
  { key: 'trade_my_setup', title: 'Trade My Setup', description: 'I will only enter when my defined setup is present.' },
  { key: 'no_overtrading', title: 'No Overtrading', description: 'Once I reach my planned trading limit, I am done for the day.' },
];

const CONDITIONS = [
  { key: 'trading_hours', title: 'Trading Hours', description: 'I only trade during my chosen trading window.' },
  { key: 'news_trading', title: 'News Trading', description: 'Choose whether news events are part of my trading rules.', options: [['avoid_news', 'Avoid News'], ['trade_news', 'Trade News'], ['no_rule', 'No Rule']], defaultValue: 'no_rule' },
  { key: 'minimum_setup_quality', title: 'Minimum Setup Quality', description: 'Define the minimum setup quality I am willing to trade. This is a personal rule, not a recommendation.', options: [['a_plus_only', 'A+ Only'], ['a_or_a_plus', 'A or A+'], ['any_valid_setup', 'Any Valid Setup']], defaultValue: 'a_or_a_plus' },
];

function RuleToggle({ label, enabled, onToggle, saving = false }) {
  return <button type="button" className="rb-toggle" aria-label={label} aria-pressed={enabled}
    disabled={saving} onClick={onToggle}><span aria-hidden="true" />{enabled ? 'On' : 'Off'}</button>;
}

function NumberRule({ rule, stored, accountId, inputRef, onToday }) {
  const [value, setValue] = useState(stored?.value ?? '');
  const [unit, setUnit] = useState(stored?.unit || rule.unit);
  const [effectiveFrom, setEffectiveFrom] = useState(todayLocal);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const router = useRouter();
  const fieldId = 'rb-limit-' + rule.key;
  useEffect(() => {
    setValue(stored?.value ?? '');
    setUnit(stored?.unit || rule.unit);
  }, [stored?.value, stored?.unit, rule.unit]);

  async function save(event) {
    event.preventDefault();
    if (saving) return;
    setError('');
    setNotice('');
    const amount = Number(value);
    if (!Number.isFinite(amount) || amount <= 0) { setError('Enter a value greater than zero.'); return; }
    if (['maximum_trades_per_day', 'consecutive_loss_limit'].includes(rule.key) && !Number.isInteger(amount)) {
      setError('Enter a whole number of at least one.'); return;
    }
    if (!effectiveFrom) { setError('Choose an effective date.'); return; }
    setSaving(true);
    try {
      const result = await saveDisciplineRule({
        account_id: accountId, category: 'non_negotiable', rule_key: rule.key, rule_type: rule.type, title: rule.title,
        description: rule.detail, value, unit, effective_from: effectiveFrom,
        sort_order: NON_NEGOTIABLES.findIndex(item => item.key === rule.key) + 1,
      });
      if (result.error) { setError(result.error); return; }
      setValue(result.currentValue || stored?.value || '');
      setUnit(result.currentUnit || stored?.unit || rule.unit);
      setNotice((result.scheduled ? 'Scheduled for ' : 'Saved from ') + formatTradingDate(result.effectiveFrom) + '.');
      setEffectiveFrom(todayLocal());
      router.refresh();
    } catch {
      setError('Could not save this limit. Try again.');
    } finally {
      setSaving(false);
    }
  }

  return <form onSubmit={save} className="rb-limit-form" aria-labelledby={fieldId + '-title'}>
    <h3 id={fieldId + '-title'}>{rule.title}</h3>
    <p className="rb-muted">{rule.hint || rule.detail}</p>
    <div className="rb-fields">
      <label htmlFor={fieldId}>Limit
        <span className="rb-input-wrap">
          <input id={fieldId} ref={inputRef} value={value} onChange={event => { setValue(event.target.value); setError(''); setNotice(''); }}
            inputMode={rule.key === 'maximum_trades_per_day' || rule.key === 'consecutive_loss_limit' ? 'numeric' : 'decimal'}
            aria-label={rule.title} aria-invalid={Boolean(error)} aria-describedby={error ? fieldId + '-error' : undefined}
            placeholder={String(rule.value)} />
          {!rule.units && <span>{unit}</span>}
        </span>
      </label>
      {rule.units && <label>Unit<select value={unit} onChange={event => setUnit(event.target.value)}>{rule.units.map(option => <option key={option}>{option}</option>)}</select></label>}
      <label>Effective from<input type="date" value={effectiveFrom} onChange={event => { setEffectiveFrom(event.target.value); setNotice(''); }} /></label>
    </div>
    {!stored && <p className="rb-form-hint">{RULEBOOK_DEFAULT_LIMITS[rule.key]
      ? 'The example value is the default used in retrospective Analytics comparisons.'
      : 'Choose the amount you want to use for this rule.'}</p>}
    {error && <p id={fieldId + '-error'} role="alert" className="mt-2 text-sm text-rose-300">{error}</p>}
    <div className="rb-save-actions">
      <button type="submit" disabled={saving} className="rb-save">{saving ? 'Saving…' : 'Save limit'}</button>
      {notice && <><span role="status">{notice}</span><button type="button" className="rb-link" onClick={onToday}>View today’s rules →</button></>}
    </div>
  </form>;
}

// A control reflects its saved rule after the server accepts the change.
function useRuleWriter(accountId) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const inFlight = useRef(false);
  const router = useRouter();
  async function write(fields) {
    if (inFlight.current) return false;
    inFlight.current = true;
    setSaving(true);
    setError('');
    try {
      const result = await saveDisciplineRule({ account_id: accountId, effective_from: todayLocal(), sort_order: 1, ...fields });
      if (result.error) { setError(result.error); return false; }
      router.refresh();
      return true;
    } catch {
      setError('Could not save this rule. Try again.');
      return false;
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
  }
  return { write, saving, error };
}

function ToggleRule({ rule, stored, accountId, custom = false }) {
  const enabled = Boolean(stored?.enabled);
  const { write, saving, error } = useRuleWriter(accountId);
  return <div className="rb-option">
    <div className="rb-option-head"><h3>{rule.title}</h3>
      <RuleToggle label={rule.title} enabled={enabled} saving={saving} onToggle={() => write({
        category: custom ? 'custom' : 'behavior', rule_key: rule.key, rule_type: custom ? 'custom_behavior' : rule.key,
        title: rule.title, description: rule.description, value: '', unit: null, enabled: !enabled,
      })} />
    </div>
    <p className="rb-muted">{rule.description}</p>
    {error && <p role="alert" className="rb-error">{error}</p>}
  </div>;
}

function SegmentedRule({ rule, stored, accountId }) {
  const value = stored?.value || rule.defaultValue;
  const enabled = Boolean(stored?.enabled);
  const { write, saving, error } = useRuleWriter(accountId);
  function save(nextValue, nextEnabled) {
    return write({ category: 'condition', rule_key: rule.key, rule_type: rule.key, title: rule.title,
      description: rule.description, value: nextValue, unit: null, enabled: nextEnabled });
  }
  return <div className="rb-option">
    <div className="rb-option-head"><h3>{rule.title}</h3>
      <RuleToggle label={rule.title} enabled={enabled} saving={saving} onToggle={() => save(value, !enabled)} />
    </div>
    <p className="rb-muted">{rule.description}</p>
    <div className="rb-choices">{rule.options.map(([key, label]) => <button key={key} type="button" disabled={saving}
      aria-pressed={value === key} onClick={() => save(key, enabled)}>{label}</button>)}</div>
    {error && <p role="alert" className="rb-error">{error}</p>}
  </div>;
}

function TradingHours({ stored, accountId }) {
  const enabled = Boolean(stored?.enabled);
  const sessions = stored?.metadata?.sessions || [];
  const { write, saving, error } = useRuleWriter(accountId);
  function save(nextSessions, nextEnabled) {
    return write({ category: 'condition', rule_key: 'trading_hours', rule_type: 'trading_sessions', title: 'Trading Hours',
      description: 'I only trade during my chosen sessions.', value: nextSessions.join(', '), unit: 'sessions',
      enabled: nextEnabled, metadata: { sessions: nextSessions } });
  }
  return <div className="rb-option">
    <div className="rb-option-head"><h3>Trading Hours</h3>
      <RuleToggle label="Trading hours" enabled={enabled} saving={saving} onToggle={() => save(sessions, !enabled)} />
    </div>
    <p className="rb-muted">Choose the sessions you trade.</p>
    <div className="rb-choices">{['Asian', 'London', 'New York'].map(session =>
      <button key={session} type="button" disabled={saving} aria-pressed={sessions.includes(session)}
        onClick={() => save(sessions.includes(session) ? sessions.filter(s => s !== session) : [...sessions, session], enabled)}>{session}</button>)}</div>
    {error && <p role="alert" className="rb-error">{error}</p>}
  </div>;
}

function CustomRuleModal({ onClose, accountId, onSaved }) {
  const dialog = useRef(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const { write, saving, error } = useRuleWriter(accountId);
  useEffect(() => {
    const node = dialog.current;
    node.showModal();
    return () => { if (node.open) node.close(); };
  }, []);
  async function save(event) {
    event.preventDefault();
    if (!title.trim()) return;
    const saved = await write({ category: 'custom', rule_key: 'custom_' + Date.now(), rule_type: 'custom_behavior',
      title, description, value: '', unit: null, enabled: false, sort_order: 99 });
    if (saved) onSaved();
  }
  return <dialog ref={dialog} aria-labelledby="rb-custom-title" className="ws-quick-dialog rb-custom" onCancel={onClose}>
    <form onSubmit={save}>
      <h2 id="rb-custom-title">Add custom rule</h2>
      <label>Rule name<input value={title} autoFocus required maxLength={100} onChange={event => setTitle(event.target.value)} /></label>
      <label>Description<textarea rows={3} value={description} onChange={event => setDescription(event.target.value)} /></label>
      {error && <p role="alert" className="rb-error">{error}</p>}
      <div className="rb-save-actions">
        <button type="button" className="rb-link" disabled={saving} onClick={onClose}>Cancel</button>
        <button type="submit" className="ws-primary" disabled={saving || !title.trim()}>{saving ? 'Saving…' : 'Save rule'}</button>
      </div>
    </form>
  </dialog>;
}

const sections = [
  { id: 'today', label: 'Today' },
  { id: 'edit', label: 'Edit rules' },
  { id: 'history', label: 'Rule history' },
];
const titles = Object.fromEntries([...NON_NEGOTIABLES, ...BEHAVIORS, ...CONDITIONS].map(rule => [rule.key, rule.title]));
function titleFor(key, title) {
  return title || titles[key] || (key === 'rule_break_response' ? 'When I break a rule' : key?.replaceAll('_', ' ')) || 'Rule';
}

export default function RulebookDisciplinePage({ rules, accountId, accountName, initialDate }) {
  const [today, setToday] = useState(initialDate);
  const [section, setSection] = useState('today');
  const [editorOpened, setEditorOpened] = useState(false);
  const [showCustom, setShowCustom] = useState(false);
  const { write: writeResponse, saving: savingResponse, error: responseError } = useRuleWriter(accountId);
  const firstInput = useRef(null);
  const focusFirstInput = useRef(false);
  const tabList = useRef(null);
  const book = useMemo(() => rulebookForDate(rules, accountId, today), [rules, accountId, today]);
  const stored = book.current;
  const response = stored.rule_break_response?.value || 'review_first';
  const responseEnabled = Boolean(stored.rule_break_response?.enabled);

  useEffect(() => {
    // Use the same trading-day boundary as the history and Analytics calculations.
    const update = () => setToday(rulebookDate());
    const midnight = Date.parse(today + 'T00:00:00+05:30') + 86400000;
    const timer = window.setTimeout(update, Math.max(1, midnight - Date.now()));
    document.addEventListener('visibilitychange', update);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', update);
    };
  }, [today]);

  useEffect(() => {
    if (section === 'edit' && focusFirstInput.current) {
      firstInput.current?.focus();
      focusFirstInput.current = false;
    }
  }, [section]);

  function selectTab(id, focus = false) {
    if (id === 'edit') setEditorOpened(true);
    setSection(id);
    if (focus) tabList.current?.querySelector('#rb-tab-' + id)?.focus();
  }
  function handleTabKey(event, index) {
    let next;
    switch (event.key) {
      case 'ArrowRight': next = (index + 1) % sections.length; break;
      case 'ArrowLeft': next = (index + sections.length - 1) % sections.length; break;
      case 'Home': next = 0; break;
      case 'End': next = sections.length - 1; break;
      default: return;
    }
    event.preventDefault();
    selectTab(sections[next].id, true);
  }

  function saveResponse(value, enabled) {
    return writeResponse({ category: 'response', rule_key: 'rule_break_response', rule_type: 'rule_break_response',
      title: 'When I Break a Rule', description: 'Decide what happens after I violate one of my own rules.', value, unit: null, enabled });
  }

  return <div className="ws-page rb-page">
    <header className="ws-hero rb-hero">
      <WorkspaceParticles />
      <div>
        <p className="ws-account"><i aria-hidden="true" />{accountName || 'Global rules'}</p>
        <h1>Rulebook</h1>
        <p className="rb-intro">{accountName ? 'Your trading limits and commitments for this account.' : 'Your shared trading limits and commitments.'}</p>
      </div>
      <time dateTime={today} className="rb-date">{formatTradingDate(today)} <span>· IST</span></time>
    </header>

    <div ref={tabList} className="rb-tabs" role="tablist" aria-label="Rulebook sections">
      {sections.map(({ id, label }, index) => <button key={id} type="button" role="tab"
        id={'rb-tab-' + id} aria-selected={section === id} aria-controls={'rb-panel-' + id}
        tabIndex={section === id ? 0 : -1} onClick={() => selectTab(id)} onKeyDown={event => handleTabKey(event, index)}>
        {label}
      </button>)}
    </div>

    <div id="rb-panel-today" role="tabpanel" aria-labelledby="rb-tab-today" hidden={section !== 'today'}>
      {section === 'today' && <RulebookOverview book={book} accountName={accountName} titleFor={titleFor}
        onEditLimit={() => { focusFirstInput.current = true; selectTab('edit'); }}
        onHistory={() => selectTab('history', true)} />}
    </div>

    <div id="rb-panel-edit" role="tabpanel" aria-labelledby="rb-tab-edit" hidden={section !== 'edit'}>
      {editorOpened && <div className="rb-editor">
        <section>
          <h2>Trading limits</h2>
          <p className="rb-muted">{accountName ? 'Changes you save here apply to ' + accountName + '.' : 'Global rules apply across accounts. A saved account rule takes precedence.'}</p>
          <div className="rb-form-grid">
            {NON_NEGOTIABLES.map(rule => <NumberRule key={rule.key} rule={rule} stored={stored[rule.key]}
              accountId={accountId} inputRef={rule.key === 'daily_loss_limit' ? firstInput : undefined}
              onToday={() => selectTab('today', true)} />)}
          </div>
        </section>

        <section><h2>Trading behavior</h2>
          <div className="rb-form-grid">
            {BEHAVIORS.map(rule => <ToggleRule key={rule.key} rule={rule} stored={stored[rule.key]} accountId={accountId} />)}
            {Object.values(stored).filter(rule => rule.category === 'custom').map(rule =>
              <ToggleRule key={rule.rule_key} rule={{ key: rule.rule_key, title: rule.title, description: rule.guidance }}
                stored={rule} accountId={accountId} custom />)}
          </div>
          <button type="button" className="rb-link mt-3" onClick={() => setShowCustom(true)}>+ Add custom rule</button>
        </section>

        <section><h2>Trading conditions</h2>
          <div className="rb-form-grid">
            <TradingHours stored={stored.trading_hours} accountId={accountId} />
            {CONDITIONS.slice(1).map(rule => <SegmentedRule key={rule.key} rule={rule} stored={stored[rule.key]} accountId={accountId} />)}
          </div>
        </section>

        <section className="ws-panel">
          <div className="rb-section-head"><h2>When I break a rule</h2>
            <RuleToggle label="When I break a rule" enabled={responseEnabled} saving={savingResponse}
              onToggle={() => saveResponse(response, !responseEnabled)} />
          </div>
          <div className="rb-responses">
            {[['stop_trading', 'Stop trading', 'Stop for the day.'], ['take_a_break', 'Take a break', 'Pause for 30 minutes.'],
              ['review_first', 'Review first', 'Review the trade before taking another position.']].map(([key, title, description]) =>
                <button key={key} type="button" aria-pressed={response === key} disabled={savingResponse}
                  onClick={() => saveResponse(key, responseEnabled)}>
                  <strong>{title}</strong><span>{description}</span>
                </button>)}
          </div>
          {responseError && <p role="alert" className="mt-2 text-sm text-rose-300">{responseError}</p>}
        </section>
        {showCustom && <CustomRuleModal accountId={accountId} onClose={() => setShowCustom(false)}
          onSaved={() => setShowCustom(false)} />}
      </div>}
    </div>
    <div id="rb-panel-history" role="tabpanel" aria-labelledby="rb-tab-history" hidden={section !== 'history'}>
      {section === 'history' && <RuleHistory history={book.history} titleFor={titleFor} />}
    </div>
  </div>;
}
