import { adminDB } from './access';
import { campaign } from '@/lib/redwick/automation.mjs';

export const dynamic = 'force-dynamic';

export default async function RedwickAdmin() {
  const db = await adminDB();
  if (!db) return <p>Admin access and database credentials are required.</p>;
  let mode;
  try { mode = campaign(process.env)?.kind || 'paused'; } catch {mode='configuration incomplete';}
  const count = () => db.from('redwick_waitlist').select('email',{count:'exact',head:true}).is('unsubscribed_at',null);
  const results = await Promise.all([count(),count().not('welcome_id','is',null),count().not('launch_id','is',null),
    count().not('last_error','is',null),
    db.from('redwick_waitlist').select('email,created_at,unsubscribed_at,welcome_at,launch_at,last_error,attempts')
      .order('created_at',{ascending:false}).limit(50)]);
  if (results.some(r=>r.error)) return <p>Waitlist unavailable. Check both RedWick migrations and the server credentials.</p>;
  return <section className="mx-auto max-w-6xl space-y-6">
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div><h1 className="text-2xl font-bold">RedWick waitlist</h1>
        <p className="mt-2 text-sm text-white/60">Email mode · {mode} · Counts include active subscribers only.</p></div>
      <a className="rounded-lg bg-amber-200 px-4 py-3 font-semibold text-black" href="/admin/redwick/export">Export active emails (CSV)</a>
    </div>
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {['Subscribers','Welcome accepted','Launch accepted','Send errors'].map((name,i)=>
        <div key={name} className="rounded-xl border border-white/10 bg-white/5 p-4"><p className="text-sm text-white/70">{name}</p>
          <strong className="text-3xl">{results[i].count}</strong></div>)}
    </div>
    <h2 className="font-semibold">Latest 50 registrations</h2>
    <div className="overflow-x-auto"><table className="w-full whitespace-nowrap text-left text-sm">
      <thead><tr>{['Email','Joined (IST)','Status'].map(k=><th className="p-3" key={k}>{k}</th>)}</tr></thead>
      <tbody>{results[4].data.map(row=><tr className="border-t border-white/10" key={row.email}>
        <td className="p-3">{row.email}</td><td className="p-3">{new Date(row.created_at).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})}</td>
        <td className="p-3">{row.unsubscribed_at?'Unsubscribed':row.last_error?row.last_error+' · attempts '+row.attempts:
          row.launch_at?'Launch accepted':row.welcome_at?'Welcome accepted':'Pending'}</td>
      </tr>)}</tbody>
    </table></div><p className="text-xs text-white/60">Accepted means Resend received the message. Check delivery and bounces in Resend.</p>
  </section>;
}
