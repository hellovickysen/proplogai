'use server';
import {manualOrder} from '@/lib/redwick/access.mjs';
import {checkTrial} from '@/lib/redwick/trial-source.mjs';
import {adminDB} from '../access';
import {readOrder,applyOrder,accessEnabled} from '@/lib/redwick/service.mjs';

// Read-only diagnostic restricted to existing trial orders. Never expose provider payloads.
export async function inspectTrial(id){
  const db=await adminDB();
  if(!db||!accessEnabled(process.env)||typeof id!=='string'||!/^pay_[A-Za-z0-9]{6,64}$/.test(id))
    throw Error('Access unavailable');
  const row=await readOrder(db,'payment_id',id);
  if(row?.doc.plan!=='trial'||row.doc.amount!==9900||row.doc.id!==id)throw Error('Order unavailable');
  const result=await checkTrial(id,process.env);
  if(!result.ok)return result.reason;
  if((row.doc.email&&row.doc.email!==result.email)||(row.doc.username&&row.doc.username!==result.username))
    return 'Buyer details differ from the saved order. Reconcile manually.';
  if(!result.username)return 'Payment confirmed. Check the buyer’s TradingView username.';
  return result.source==='page'?'Razorpay page, payment and buyer match.':'Razorpay payment, paid order, email and TradingView username match.';
}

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
