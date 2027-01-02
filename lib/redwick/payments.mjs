import {subscriptions} from '../../app/redwick/subscriptions.mjs';
import {trial} from './trial.mjs';
import {createOrder,validName,validAddress} from './access.mjs';

const paymentId=id=>typeof id==='string'&&/^pay_[A-Za-z0-9]{6,64}$/.test(id);

// Called only after the main webhook has verified the raw Razorpay signature.
// Approval, subscription creation and authorisation are not proof of a captured payment.
export function classify(event,env,now=Date.now()){
  const p=event.payload?.payment?.entity, sub=event.payload?.subscription?.entity;
  const refund=event.payload?.refund?.entity;
  if(event.event==='refund.processed'&&paymentId(refund?.payment_id)){
    return {kind:'refund',id:refund.payment_id};
  }
  if(!['payment.captured','order.paid','payment_link.paid','subscription.charged'].includes(event.event)||
    !paymentId(p?.id)||p.status!=='captured'||![true,1,'1'].includes(p.captured)||p.currency!=='INR')return null;
  const link=event.event==='payment_link.paid'?event.payload.payment_link?.entity:null;
  const subscription=event.event==='subscription.charged';
  const plan=subscription?Object.keys(subscriptions).find(k=>subscriptions[k].planId===sub?.plan_id):'trial';
  if(!plan)return null;
  if(subscription&&(!/^sub_[A-Za-z0-9]+$/.test(sub.id)||sub.notes?.product!=='RedWick Gold Pulse'))return null;
  if(!subscription&&(p.amount!==trial.price*100||(!link&&p.invoice_id)||p.subscription_id))return null;
  if(subscription&&sub.paid_count!==1)return null; // Renewal handling is independent of first access.
  const amount=subscription?subscriptions[plan].amount:trial.price*100;
  const email=validAddress(p.email)?p.email.toLowerCase():null;
  const name=subscription?sub.notes.tradingview_username:p.notes?.tradingview_username;
  // Do not infer a hosted payment page from amount, description or editable notes.
  // Until the merchant supplies trusted page attribution, the operator verifies the source.
  const matchedLink=Boolean(link&&link.status==='paid'&&link.currency==='INR'&&link.amount===p.amount&&
    link.amount_paid===p.amount&&link.order_id&&link.order_id===p.order_id&&link.id&&link.id===env.REDWICK_TRIAL_LINK_ID);
  const verifiedSource=subscription||matchedLink||Boolean(env.REDWICK_TRIAL_PAGE_ID&&p.payment_page_id===env.REDWICK_TRIAL_PAGE_ID);
  const paidAt=event.created_at*1000;
  const mismatch=p.amount!==amount||p.amount_refunded>0||p.refund_status||
    !Number.isSafeInteger(paidAt)||paidAt<=0||paidAt>now+300000||
    (subscription&&(sub.notes.billing!==plan||sub.quantity!==1||sub.total_count!==subscriptions[plan].cycles));
  const reason=mismatch?'Check amount, plan, date or refund':!verifiedSource?'Verify ₹99 checkout source':
    !email?'Verify purchase email':null;
  const o=createOrder({id:p.id,plan,amount:p.amount,paidAt:paidAt||null,verifiedSource,
    periodEnd:subscription&&Number.isSafeInteger(sub.current_end)&&sub.current_end>0&&sub.current_end<8640000000000?sub.current_end*1000:null,
    nextCharge:subscription&&Number.isSafeInteger(sub.charge_at)&&sub.charge_at*1000>now?sub.charge_at*1000:null,
    subscription:subscription?sub.id:null,email:verifiedSource?email:null,
    username:verifiedSource&&validName(name)?name:null,reason,reviewable:!mismatch},now);
  return {kind:'payment',id:p.id,order:o};
}

export async function acceptGoldPulse(db,event,env=process.env){
  if(env.VERCEL_ENV!=='production'||env.REDWICK_ACCESS_ENABLED!=='true')return false;
  const job=classify(event,env);
  if(!job)return false;
  const {error}=await db.rpc('redwick_record_payment',{pid:job.id,entry:job.order||null});
  if(error)throw Error('Gold Pulse payment reconciliation unavailable');
  // The same merchant handles other products. Let unrelated refunds and ambiguous
  // payments continue through the existing route.
  return Boolean(job.order?.subscription);
}
