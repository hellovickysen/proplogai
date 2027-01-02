import {waitlistDB} from '@/lib/redwick/db';
import {accessProbe} from '@/lib/redwick/access-probe.mjs';
import {runOrders} from '@/lib/redwick/service.mjs';

export const dynamic='force-dynamic';
export const maxDuration=60;

export async function POST(request){
  const ticket=/^Bearer ([a-f0-9]{64})$/.exec(request.headers.get('authorization')||'')?.[1];
  if(!ticket||process.env.VERCEL_ENV!=='production')return Response.json({error:'Unauthorized'},{status:401});
  const params=new URL(request.url).searchParams;
  try{
    const db=waitlistDB();
    const check=await db.rpc('consume_redwick_tick',{ticket});
    if(check.error||check.data!==true)return Response.json({error:'Unauthorized'},{status:401});
    if(params.has('mode')){
      const result=await accessProbe(db,params.get('mode'),params.get('kind'),
        request.headers.get('x-test-inbox'),process.env);
      return Response.json(result);
    }
    return Response.json({service:await runOrders(db,process.env)});
  }catch{
    return Response.json({error:'Check RedWick configuration and database'},{status:503});
  }
}
