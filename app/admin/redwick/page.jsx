import {adminDB} from './access';
import {updateOrder,addOrder} from './orders/actions';
import {accessEnabled,mailEnabled} from '@/lib/redwick/service.mjs';
import OrderConsole from './orders/OrderConsole';

export const dynamic='force-dynamic';

export default async function RedwickAdmin({searchParams}){
  const db=await adminDB();
  if(!db)return <p>Admin access required.</p>;
  if(!accessEnabled(process.env))return <p>Gold Pulse access processing is paused.</p>;
  const page=Math.max(1,parseInt(searchParams.page,10)||1);
  const {data,error,count}=await db.from('redwick_orders').select('doc,version',{count:'exact'})
    .order('updated_at',{ascending:false}).order('payment_id').range(100*(page-1),100*page-1);
  if(error)return <p>Could not load access records.</p>;
  return <>
    <OrderConsole key={page} initial={data} initialTime={Date.now()} onSave={updateOrder}
      onAdd={addOrder} mailReady={mailEnabled(process.env)}/>
    <nav className="flex justify-between">{page>1&&<a href={'?page='+(page-1)}>Previous</a>}
    Page {page} of {Math.max(1,Math.ceil(count/100))} · {count} orders
    {count>100*page&&<a href={'?page='+(page+1)}>Next</a>}</nav></>;
}
