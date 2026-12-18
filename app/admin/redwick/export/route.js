import { adminDB } from '../access';
import { csv } from '@/lib/redwick/csv.mjs';

export const dynamic = 'force-dynamic';
export async function GET() {
  const db = await adminDB();
  if (!db) return new Response('Forbidden',{status:403});
  const rows = [];
  for (;;) {
    let query = db.from('redwick_waitlist').select('email,created_at,welcome_at,launch_at,campaign_source,campaign_medium,campaign_name')
      .is('unsubscribed_at',null).order('email').limit(500);
    if (rows.length) query = query.gt('email',rows.at(-1).email);
    const {data,error} = await query;
    if (error) return new Response('Export unavailable',{status:503});
    if (!data.length) break;
    rows.push(...data);
  }
  return new Response(csv(rows),{headers:{'Content-Type':'text/csv; charset=utf-8',
    'Content-Disposition':'attachment; filename="redwick-waitlist.csv"','Cache-Control':'private, no-store'}});
}
