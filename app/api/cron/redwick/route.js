import {waitlistDB} from '@/lib/redwick/db';
import {runOrders} from '@/lib/redwick/service.mjs';

export const dynamic='force-dynamic';
export const maxDuration=60;

export async function POST(request){
  const ticket=/^Bearer ([a-f0-9]{64})$/.exec(request.headers.get('authorization')||'')?.[1];
  if(!ticket||process.env.VERCEL_ENV!=='production')return Response.json({error:'Unauthorized'},{status:401});
  if(new URL(request.url).searchParams.has('mode'))return Response.json({error:'Closed'},{status:410});
  try{
    const db=waitlistDB();
    const check=await db.rpc('consume_redwick_tick',{ticket});
    if(check.error||check.data!==true)return Response.json({error:'Unauthorized'},{status:401});
    return Response.json({service:await runOrders(db,process.env)});
  }catch{
    return Response.json({error:'Check RedWick configuration and database'},{status:503});
  }
}
