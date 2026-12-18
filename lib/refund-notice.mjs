import { mail } from './branded-mail.mjs';
export function refundMessage({amount,currency}) {
  if (!Number.isSafeInteger(amount) || amount<=0 || !/^[A-Z]{3}$/.test(currency)) throw new Error('Invalid refund details');
  const fmt=new Intl.NumberFormat('en-US',{style:'currency',currency,currencyDisplay:'code'});
  const total=fmt.format(amount / 10 ** fmt.resolvedOptions().maximumFractionDigits);
  const subject='PropLogAI refund processed';
  return mail({subject,category:'Billing',title:'Refund processed',
    blocks:['Razorpay has processed a refund for your PropLogAI payment.',
      {rows:[['Refund amount',total]]},'Your bank may take additional time to show the credit.']});
}

export async function recordRefund(db,event) {
  if(event.event!=='refund.processed') return;
  const r=event.payload?.refund?.entity;
  const payment=event.payload?.payment?.entity;
  if(r?.status!=='processed' || !/^rfnd_[A-Za-z0-9]+$/.test(r.id) || !/^pay_[A-Za-z0-9]+$/.test(r.payment_id)
    || (payment && (payment.id!==r.payment_id || (payment.currency && payment.currency!==r.currency)
      || (Number.isSafeInteger(payment.amount) && payment.amount<r.amount)))) throw new Error('Invalid refund reference');
  refundMessage(r);
  const {error}=await db.from('email_refund_review').upsert({
    refund_id:r.id,payment_id:r.payment_id,amount:r.amount,currency:r.currency,
  },{onConflict:'refund_id',ignoreDuplicates:true});
  if(error) throw new Error('Refund review unavailable');
}
