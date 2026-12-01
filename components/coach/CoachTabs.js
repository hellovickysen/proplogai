'use client';

const tabs = [
  ['overview', 'Overview'], ['analysis', 'Trade analysis'], ['review', 'Reviews'], ['playbook', 'Growth plan'],
];

export default function CoachTabs({ active, onChange, interactive }) {
  function handleKey(event, index) {
    let next;
    switch (event.key) {
      case 'ArrowRight': next = (index + 1) % tabs.length; break;
      case 'ArrowLeft': next = (index + tabs.length - 1) % tabs.length; break;
      case 'Home': next = 0; break;
      case 'End': next = tabs.length - 1; break;
      default: return;
    }
    event.preventDefault();
    onChange(tabs[next][0], true);
  }

  return <div className="coach-tabs" role="tablist" aria-label="Coach sections">
    {tabs.map(([id, label], index) => <button key={id} type="button" role="tab" disabled={!interactive}
      id={'coach-tab-' + id} aria-controls={'coach-panel-' + id} aria-selected={active === id}
      tabIndex={active === id ? 0 : -1} onKeyDown={event => handleKey(event, index)} onClick={() => onChange(id)}>
      {label}
    </button>)}
  </div>;
}
