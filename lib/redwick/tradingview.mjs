import {DAY,HOUR,validName,validAddress,transition} from './access.mjs';

export const scriptId='0KEEUi0k';
export const scriptUrl='https://www.tradingview.com/script/'+scriptId+'-Gold-Pulse-RedWick/';
export const profileUrl=username=>validName(username)?'https://www.tradingview.com/u/'+username+'/':null;
const isTime=t=>Number.isSafeInteger(t)&&t>0&&t<8640000000000000;

// For legacy orders without billing dates, show a calendar estimate only.
// Preserve the local time in India and clamp Jan 31 / Feb 29 to the last valid day.
export function accessPeriod(o,start){
  if(o.plan==='trial'){
    if(isTime(o.ends))return {end:o.ends,source:'recorded'};
    return isTime(start)?{end:start+10*DAY,source:'grant'}:null;
  }
  if(!['monthly','yearly'].includes(o.plan))return null;
  if(isTime(o.periodEnd))return {end:o.periodEnd,source:'billing'};
  if(!isTime(o.paidAt))return null;
  const date=new Date(o.paidAt+5.5*HOUR);
  const day=date.getUTCDate();
  date.setUTCMonth(date.getUTCMonth()+(o.plan==='monthly'?1:12),1);
  const last=new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth()+1,0)).getUTCDate();
  date.setUTCDate(Math.min(day,last));
  return {end:date.getTime()-5.5*HOUR,source:'estimate'};
}

// Caller supplies the latest verified order and the complete set of other rights
// for this username. Fail closed on missing evidence or conflicting grants.
export async function syncAccess(client,o,job,now=Date.now()){
  const review=reason=>({status:'review',reason});
  if(!client)return {status:'disabled'};
  if(!o||!job||!isTime(now)||!validName(o.username)||!validAddress(o.email)||!o.verifiedSource||
    !isTime(o.verified)||o.verified>now||o.reason||job.otherAccess!==false||
    !/^pay_[A-Za-z0-9]{6,64}$/.test(o.id)||!['trial','monthly','yearly'].includes(o.plan)||
    (o.plan!=='trial'&&!/^sub_[A-Za-z0-9]{6,64}$/.test(o.subscription))||
    job.username!==o.username||job.paymentId!==o.id||!isTime(o.paidAt)||o.paidAt>now)
    return review('Verify purchase, username and other access first.');
  const grant=job.action==='grant',renew=job.action==='renew',revoke=job.action==='revoke';
  if(grant){
    if(o.stage!=='ready'||o.ends!=null||o.started!=null||!isTime(job.start)||job.start>now||job.start<o.verified||now-job.start>60000)
      return review('Verify the activation time and order status.');
  }else if(renew||revoke){
    if(o.stage!=='active'||!isTime(o.started)||o.started>now||(o.plan==='trial'&&!isTime(o.ends)))return review('Verify the current access first.');
    if(renew&&(o.plan==='trial'||!o.subscription||job.subscription!==o.subscription||job.captured!==true||
      !isTime(job.periodEnd)||job.periodEnd<=now||!isTime(o.periodEnd)||job.periodEnd<=o.periodEnd))
      return review('A confirmed renewal period is required.');
    if(revoke&&job.refundConfirmed!==true)return review('Verify the refund first.');
  }else return review('Unknown action.');
  const period=accessPeriod(o,job.start);
  if(!period||period.source==='estimate'||(!renew&&!revoke&&period.end<=now))
    return review('Check the paid period in Razorpay.');
  const desired=renew?job.periodEnd:period.end;
  const activation=grant?transition(o,{action:'activate',confirmed:true,username:o.username,at:job.start},'TradingView API',now):null;
  const current=await client.read(o.username);
  if(revoke){
    if(current!==null){
      if(current.end!==period.end)return review('Existing access differs. Check TradingView.');
      await client.remove(o.username);
      if(await client.read(o.username)!==null)return review('Removal not confirmed.');
    }
    return {status:'removed'};
  }
  if(current?.end!==desired){
    if(current&&(grant||current.end!==period.end))return review('Existing access differs. Check TradingView.');
    await client.set(o.username,desired);
    if((await client.read(o.username))?.end!==desired)return review('Access not confirmed.');
  }
  if(renew)return {status:'extended',end:desired};
  // Release the proposed order with its queued guide only after provider verification.
  return {status:'granted',end:desired,doc:activation};
}
