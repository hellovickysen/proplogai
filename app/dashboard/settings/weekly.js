'use server';

import { randomUUID } from 'node:crypto';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { readAnalyticsAccountScope } from '@/lib/analytics-account-scope.mjs';
import { addressHash } from '@/lib/email-jobs.mjs';

export async function weeklySettings(change) {
  if (process.env.WEEKLY_EMAIL_ENABLED !== 'true') return null;
  const client = createClient();
  const { data: { user } } = await client.auth.getUser();
  const db = createAdminClient();
  if (!user || !db) return null;
  const scope = await readAnalyticsAccountScope(client, user);
  const changed_at = new Date().toISOString();
  if (change?.enabled === false) {
    const { error } = await db.from('weekly_email_preferences').update({ enabled: false, changed_at }).eq('user_id', user.id);
    if (error) return { error: 'Could not unsubscribe. Try again.' };
  } else if (change?.enabled === true) {
    if (!scope.activeAccountId || scope.activeAccountId !== change.account) return { error: 'Select one trading account and reload Settings.' };
    if (!user.email_confirmed_at || !user.email) return { error: 'Verify your email first.' };
    if (typeof change.zone !== 'string' || !/^(UTC|[A-Za-z_]+\/[A-Za-z_+0-9/-]+)$/.test(change.zone)) return { error: 'Invalid time zone.' };
    try { new Intl.DateTimeFormat('en', { timeZone: change.zone }); }
    catch { return { error: 'Invalid time zone.' }; }
    const { error } = await db.from('weekly_email_preferences').upsert({
      user_id: user.id, enabled: true, zone: change.zone, account_id: scope.activeAccountId,
      address_hash: addressHash(user.email), unsubscribe_id: randomUUID(), changed_at,
    });
    if (error) return { error: 'Could not save your preference.' };
  }
  const { data, error } = await db.from('weekly_email_preferences').select('enabled,zone,account_id,address_hash')
    .eq('user_id', user.id).maybeSingle();
  if (error) return { error: 'Could not load weekly reviews.' };
  return { enabled: !!data?.enabled, zone: data?.zone, account: scope.activeAccountId, name: scope.accountName,
    paused: !!data?.enabled && (data.account_id !== scope.activeAccountId || !user.email || data.address_hash !== addressHash(user.email)) };
}
