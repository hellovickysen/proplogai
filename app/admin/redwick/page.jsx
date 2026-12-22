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
  const [totals,pilot,initial,attribution] = await Promise.all([
    counts(db),pilotStatus(db),registrations(db,'active','',1),db.rpc('redwick_campaign_totals')
  ]);
  return <section className="mx-auto max-w-6xl space-y-6">
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div><h1 className="text-2xl font-bold">RedWick waitlist</h1>
        <p className="mt-2 text-sm text-white/70">Email mode · {mode} · Separate from PropLogAI newsletter subscriptions.</p></div>
      <div className="flex flex-wrap gap-2"><a className="rounded-lg bg-amber-200 px-4 py-3 font-semibold text-black" href="/admin/redwick/export">Export active launch list (CSV)</a><a className="rounded-lg border border-amber-200 px-4 py-3 text-amber-200" href="/admin/redwick/export?scope=updates">Export RedWick updates opt-ins (CSV)</a></div>
    </div>
    <section className="rounded-xl border border-white/10 p-5">
      <h2 className="text-lg font-semibold">Waitlist registrations by source</h2>
      <p className="mt-1 text-sm text-white/65">Unique registrations, grouped by their first signup source. Up to 12 sources.</p>
      {attribution.error ? <p className="mt-3 text-sm text-amber-200">Campaign data is unavailable.</p> : !attribution.data?.length ?
        <p className="mt-3 text-sm text-white/65">No registrations yet.</p> :
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{attribution.data.map(row=><div key={row.source} className="rounded-lg bg-white/5 p-3">
          <p className="break-words text-sm text-white/70">{row.source}</p>
          <strong className="text-2xl text-amber-200">{row.signups}</strong>
          <span className="ml-2 text-xs text-white/65">{row.active} active</span>
        </div>)}</div>}
    </section>
    <Registrations initial={initial} totals={totals} />
    <p className="text-sm text-white/65">For ongoing RedWick content, use only the RedWick updates opt-in export. Older registrations retain launch-only consent.</p>
    <aside className="space-y-2 border-t border-white/10 pt-4 text-sm text-white/70">
      {pilot && <p>Test welcome · <strong className="text-amber-200">{pilot}</strong> · Excluded from subscriber counts and exports.</p>}
      <p>Accepted means Resend received the email. Delivered means the recipient’s mail server accepted it. Inbox placement is unknown.</p>
    </aside>
  </section>;
}
