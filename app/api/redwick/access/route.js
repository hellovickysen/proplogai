import {waitlistDB} from '@/lib/redwick/db';
import {accessEnabled,readOrder,portalAction} from '@/lib/redwick/service.mjs';

export const dynamic='force-dynamic';
const respond=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}});

export async function POST(request){
  if(!accessEnabled(process.env)||request.headers.get('origin')!==new URL(request.url).origin||
    !request.headers.get('content-type')?.startsWith('application/json'))return respond({},403);
  try{
    const body=await request.text();
    if(body.length>1024)return respond({},400);
    const input=JSON.parse(body);
    if(!/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(input.token))return respond({},400);
    const db=waitlistDB();
    return respond(await portalAction(db,await readOrder(db,'portal',input.token),input));
  }catch{return respond({},409);}
}
