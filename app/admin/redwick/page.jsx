import {adminDB} from './access';
import {updateOrder,addOrder,inspectTrial} from './orders/actions';
import {accessEnabled,mailEnabled} from '@/lib/redwick/service.mjs';
import OrderConsole from './orders/OrderConsole';

export const dynamic='force-dynamic';

export default async function RedwickAdmin({searchParams}){
  const db=await adminDB();
  if(!db)return <p>Admin access required.</p>;
  if(!accessEnabled(process.env))return <p>Gold Pulse access processing is paused.</p>;
  const page=Math.max(1,parseInt(searchParams.page,10)||1);
  const alert=searchParams.alert;
  let orders=db.from('redwick_orders').select('doc,version',{count:'exact'});
  if(alert){
    const ref=typeof alert==='string'&&/^[a-f0-9-]{36}$/i.test(alert)
      ?await db.from('redwick_admin_alerts').select('payment_id').eq('id',alert).maybeSingle():null;
    if(!ref?.data)return <p>Order unavailable. <a href="/admin/redwick">View all orders</a></p>;
    orders=orders.eq('payment_id',ref.data.payment_id);
  }
  const {data,error,count}=await orders
    .order('updated_at',{ascending:false}).order('payment_id').range(100*(page-1),100*page-1);
  if(error)return <p>Could not load access records.</p>;
  return <>
    {alert&&<a href="/admin/redwick" className="text-amber-200">← All Gold Pulse orders</a>}
    <OrderConsole key={alert||page} initial={data} initialTime={Date.now()} onSave={updateOrder}
      onInspect={inspectTrial} onAdd={addOrder} mailReady={mailEnabled(process.env)}/>
    <nav className="flex justify-between">{page>1&&<a href={'?page='+(page-1)}>Previous</a>}
    Page {page} of {Math.max(1,Math.ceil(count/100))} · {count} orders
    {count>100*page&&<a href={'?page='+(page+1)}>Next</a>}</nav></>;
}
