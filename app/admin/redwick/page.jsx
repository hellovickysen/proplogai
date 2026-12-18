import { adminDB } from './access';
import { campaign } from '@/lib/redwick/automation.mjs';
import { counts, pilotStatus, registrations } from '@/lib/redwick/segments.mjs';
import Registrations from './Registrations';

export const dynamic = 'force-dynamic';

export default async function RedwickAdmin() {
  const db = await adminDB();
  if (!db) return <p>Admin access and database credentials are required.</p>;
  let mode;
  try { mode = campaign(process.env)?.kind || 'paused'; } catch {mode='configuration incomplete';}
  const [totals,pilot,initial] = await Promise.all([
    counts(db),pilotStatus(db),registrations(db,'active','',1)
  ]);
  return <section className="mx-auto max-w-6xl space-y-6">
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div><h1 className="text-2xl font-bold">RedWick waitlist</h1>
        <p className="mt-2 text-sm text-white/70">Email mode · {mode} · Separate from PropLogAI newsletter subscriptions.</p></div>
      <a className="rounded-lg bg-amber-200 px-4 py-3 font-semibold text-black" href="/admin/redwick/export">Export all active emails (CSV)</a>
    </div>
    <Registrations initial={initial} totals={totals} />
    <aside className="space-y-2 border-t border-white/10 pt-4 text-sm text-white/70">
      {pilot && <p>Test welcome · <strong className="text-amber-200">{pilot}</strong> · Excluded from subscriber counts and exports.</p>}
      <p>Accepted means Resend received the email. Delivered means the recipient’s mail server accepted it. Inbox placement is unknown.</p>
    </aside>
  </section>;
}
