import { waitlistDB } from '@/lib/redwick/db';
import { campaign } from '@/lib/redwick/automation.mjs';
import { deliver, welcomeProbe } from '@/lib/redwick/worker.mjs';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function POST(request) {
  const ticket = /^Bearer ([a-f0-9]{64})$/.exec(request.headers.get('authorization') || '')?.[1];
  if (!ticket || process.env.VERCEL_ENV!=='production') return Response.json({error:'Unauthorized'},{status:401});
  try {
    const db = waitlistDB();
    const check = await db.rpc('consume_redwick_tick',{ticket});
    if (check.error || check.data!==true) return Response.json({error:'Unauthorized'},{status:401});
    const mode = new URL(request.url).searchParams.get('mode');
    if (mode==='test' || mode==='test-status') {
      return Response.json(await welcomeProbe(db,mode,process.env));
    }
    if (mode) return Response.json({error:'Unknown mode'},{status:400});
    const job = campaign(process.env);
    if (!job) return Response.json({paused:true});
    const end = Date.now()+35000;
    const counts = {accepted:0,failed:0,skipped:0,deferred:0};
    while (Date.now()<end && counts.accepted+counts.failed+counts.skipped<30) {
      const state = await deliver(db,job,process.env);
      if (state==='empty') break;
      counts[state]++;
      if (state==='deferred' || counts.failed>=3) break;
      await new Promise(resolve=>setTimeout(resolve,600));
    }
    return Response.json({kind:job.kind,...counts},{status:counts.failed?502:200});
  } catch {
    return Response.json({error:'Check RedWick configuration and database'},{status:503});
  }
}
