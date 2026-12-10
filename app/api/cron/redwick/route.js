import { waitlistDB } from '@/lib/redwick/db';
import { campaign } from '@/lib/redwick/automation.mjs';
import { deliver } from '@/lib/redwick/worker.mjs';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function POST(request) {
  const secret = process.env.REDWICK_CRON_SECRET;
  if (!secret || request.headers.get('authorization') !== 'Bearer '+secret) {
    return Response.json({error:'Unauthorized'},{status:401});
  }
  try {
    const job = campaign(process.env);
    if (!job) return Response.json({paused:true});
    const db = waitlistDB();
    const end = Date.now()+35000;
    const counts = {accepted:0,failed:0,skipped:0};
    while (Date.now()<end && counts.accepted+counts.failed+counts.skipped<30) {
      const state = await deliver(db,job,process.env);
      if (state==='empty') break;
      counts[state]++;
      if (counts.failed>=3) break;
      await new Promise(resolve=>setTimeout(resolve,600));
    }
    return Response.json({kind:job.kind,...counts},{status:counts.failed?502:200});
  } catch {
    return Response.json({error:'Check RedWick configuration and database'},{status:503});
  }
}
