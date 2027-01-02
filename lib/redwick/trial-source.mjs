import {validAddress,validName} from './access.mjs';
import {trial} from './trial.mjs';

const amount=trial.price*100;
const hostedPage='pl_UH5GfAZ3OZ4k5X';
const cleanMail=v=>typeof v==='string'?v.trim().toLowerCase():'';
const validPayment=id=>typeof id==='string'&&/^pay_[A-Za-z0-9]{6,64}$/.test(id);
const validOrder=id=>typeof id==='string'&&/^order_[A-Za-z0-9]{6,64}$/.test(id);
const blocked=reason=>({ok:false,reason});
const transient=()=>({...blocked('Razorpay lookup unavailable. Check the payment again.'),retry:true});
const conflict='Payment and order details disagree. Check the buyer and product in Razorpay.';
const badSource='Cannot match this checkout to Gold Pulse. Verify the payment page in Razorpay.';
const otherProduct=x=>!!(x.invoice_id||x.subscription_id||x.payment_link_id||x.payment_link||x.transfer_id);
const captured=p=>p.status==='captured'&&[true,1,'1'].includes(p.captured)&&
  p.currency==='INR'&&p.amount===amount&&!p.refund_status&&p.amount_refunded===0&&!otherProduct(p);

// An authenticated read of both records is required for the hosted-page fallback.
// A generic capture, a supplied username or a checkout description alone is insufficient.
export function matchTrial(payment,order,env,notice={}){
  if(!payment||!validPayment(payment.id)||!captured(payment)||!validOrder(payment.order_id))
    return blocked('Check the captured amount, order and refund status in Razorpay.');
  if(!order||order.id!==payment.order_id||order.currency!=='INR'||order.amount!==amount||
    order.amount_paid!==amount||order.amount_due!==0||order.status!=='paid'||otherProduct(order))return blocked(conflict);
  if((notice.id&&notice.id!==payment.id)||(notice.order_id&&notice.order_id!==order.id)||
    (notice.email&&cleanMail(notice.email)!==cleanMail(payment.email)))return blocked(conflict);
  const page=env.REDWICK_TRIAL_PAGE_ID;
  const ids=[notice.payment_page_id,payment.payment_page_id,order.payment_page_id].filter(Boolean);
  if(!page||ids.some(id=>id!==page))return blocked(badSource);
  const notes=order.notes||{},fields=payment.notes||{};
  const emails=[payment.email,notes.email,fields.email].filter(Boolean).map(cleanMail);
  const names=[notes.tradingview_username,fields.tradingview_username,notice.notes?.tradingview_username].filter(Boolean);
  if(new Set(emails).size>1||new Set(names).size>1)return blocked(conflict);
  const email=emails[0],username=names[0];
  if(!validAddress(email))return blocked('Verify the purchase email in Razorpay.');
  if(!ids.length){
    // The merchant's single Gold Pulse hosted form has this exact order schema.
    // Do not extend this rule to a new page, other product or generic payment link.
    if(page!==hostedPage||order.receipt||Object.keys(notes).sort().join(',')!=='email,phone,tradingview_username'||
      !notes.email||!payment.email||!/^\+?\d{7,15}$/.test(String(notes.phone).replace(/[\s()-]/g,''))||
      !validName(notes.tradingview_username)||fields.tradingview_username!==notes.tradingview_username||
      Object.keys(fields).some(key=>!['email','phone','tradingview_username'].includes(key)))
      return blocked(badSource);
  }
  return {ok:true,email,username:validName(username)?username:null,source:ids.length?'page':'paired_order'};
}

export async function checkTrial(id,env,notice={},request=fetch){
  if(!validPayment(id)||!env.REDWICK_TRIAL_PAGE_ID||
    (notice.payment_page_id&&notice.payment_page_id!==env.REDWICK_TRIAL_PAGE_ID)||otherProduct(notice))
    return blocked(badSource);
  if(!env.RAZORPAY_KEY_ID||!env.RAZORPAY_KEY_SECRET)return blocked('Razorpay verification is not configured.');
  const auth=Buffer.from(env.RAZORPAY_KEY_ID+':'+env.RAZORPAY_KEY_SECRET).toString('base64');
  const signal=AbortSignal.timeout(3200);
  const read=async path=>{
    const response=await request('https://api.razorpay.com/v1/'+path,{
      headers:{Authorization:'Basic '+auth},cache:'no-store',redirect:'error',signal
    });
    if(!response.ok)throw Error('Lookup failed');
    return response.json();
  };
  try{
    const payment=await read('payments/'+id);
    if(payment?.id!==id||!validOrder(payment.order_id)||!captured(payment))return blocked('Check payment, order and refunds in Razorpay.');
    const order=await read('orders/'+payment.order_id);
    return matchTrial(payment,order,env,notice);
  }catch{return transient();}
}
