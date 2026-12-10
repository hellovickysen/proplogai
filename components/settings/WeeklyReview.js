'use client';

import { useEffect, useState } from 'react';
import { weeklySettings } from '@/app/dashboard/settings/weekly';

export default function WeeklyReview() {
  const [pref, setPref] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    weeklySettings().then(setPref).catch(() => setError('Could not load weekly reviews.'));
  }, []);
  if (!pref || pref.error) return <p role="status">{pref?.error || error}</p>;
  const zone = pref.enabled ? pref.zone : Intl.DateTimeFormat().resolvedOptions().timeZone;
  async function toggle() {
    setBusy(true);
    setError('');
    try {
      const next = await weeklySettings({ enabled: !pref.enabled, account: pref.account, zone });
      if (next && !next.error) setPref(next);
      else setError(next?.error || 'Weekly reviews are unavailable.');
    } catch { setError('Unable to save. Please retry.'); }
    finally { setBusy(false); }
  }
  return (
    <div className="mt-4 border-t border-white/10 pt-4 text-sm">
      <h3 className="font-semibold">Weekly journal review</h3>
      <p className="my-2 text-white/65">{pref.paused
        ? 'Paused because your account or email changed. Turn off and re-enable to update your selection.'
        : pref.account ? 'Get your note count and one focus for ' + pref.name + ' on Mondays from 08:00 (' + zone + '). Weeks without trades are skipped.'
        : 'Select a single active trading account to enable reviews.'}</p>
      <button type="button" className="rounded-lg border border-white/20 px-3 py-2 disabled:opacity-50"
        disabled={busy || (!pref.enabled && !pref.account)} onClick={toggle}>
        {busy ? 'Saving…' : pref.enabled ? 'Turn off weekly reviews' : 'Email me weekly reviews'}
      </button>
      <p role="status">{error}</p>
    </div>
  );
}
