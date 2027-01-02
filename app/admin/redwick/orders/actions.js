'use server';
import {manualOrder} from '@/lib/redwick/access.mjs';
import {adminDB} from '../access';
import {readOrder,applyOrder,accessEnabled} from '@/lib/redwick/service.mjs';

export async function updateOrder(id,input){
  const db=await adminDB();
  if(!db||!accessEnabled(process.env)||!/^pay_[A-Za-z0-9]{6,64}$/.test(id))throw Error('Access unavailable');
  return applyOrder(db,await readOrder(db,'payment_id',id),input,'RedWick admin');
}

export async function addOrder(input){
  const db=await adminDB();
  if(!db||!accessEnabled(process.env))throw Error('Access unavailable');
  const entry=manualOrder(input);
  const {data,error}=await db.rpc('redwick_record_payment',{pid:entry.id,entry});
  if(error||!data)throw Error('Check for an existing order or subscription.');
  const {doc,version}=await readOrder(db,'payment_id',entry.id);
  return {doc,version};
}
