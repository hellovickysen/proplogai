import {dateIST,plans,money,HOUR} from './access.mjs';

export const alertKinds=['purchase','pending12','pending24','expiry','support'];
const pending=['review','username','verify','ready'];
const issues={missing:'Gold Pulse is missing from Invite-only scripts.',chart:'The buyer cannot add Gold Pulse to the chart.',other:'The buyer requested setup assistance.'};
const escape=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');

export function alertRelevant(o,job,now){
  if(!o||!alertKinds.includes(job.kind)||['held','converted','expired'].includes(o.stage))return false;
  const due=Date.parse(job.due_at);
  if(!(due<=now))return false;
  switch(job.kind){
    case 'purchase':return !o.manual&&(pending.includes(o.stage)||o.stage==='active');
    case 'pending12':return pending.includes(o.stage)&&now<due+12*HOUR;
    case 'pending24':return pending.includes(o.stage);
    case 'expiry':return o.plan==='trial'&&o.stage==='active'&&o.ends===Number(job.occurrence)&&now>=o.ends;
    case 'support':return o.stage==='active'&&o.setup==='help'&&(!o.ends||now<o.ends);
    default:return false;
  }
}

export function adminMail(o,job){
  const review=o.stage==='review';
  const actions={
    review:['Check payment','Verify the product, amount and buyer in Razorpay before granting access.'],
    username:['Review order','The TradingView username is missing. Check the buyer’s details before granting access.'],
    verify:['Grant access','Verify the TradingView username, grant invite-only access in TradingView, then confirm the grant in RedWick.'],
    ready:['Grant access','Grant invite-only access in TradingView, then record the actual grant time and send the setup guide.'],
    active:['View order','Access has already been recorded. No further grant is needed.']
  };
  let [label,instruction]=actions[o.stage]||['Review order','Check the current order status.'];
  const plan=plans[o.plan];
  const titles={
    purchase:review?'Payment needs verification':'New '+plan.toLowerCase()+' purchase',
    pending12:'Access pending for 12 hours',
    pending24:'Urgent · Access pending for 24 hours',
    expiry:'Trial ended · Check TradingView access',
    support:'Customer needs setup help'
  };
  const title=titles[job.kind];
  if(!title)throw Error('Unsupported admin alert');
  let intro=review?'A captured payment needs a manual check. '+(o.reason||''): 'Razorpay recorded a Gold Pulse payment.';
  if(job.kind==='pending12'||job.kind==='pending24'){
    intro='This order is still waiting for activation. '+(review?'Payment details need verification.':'Check whether the buyer needs help.');
  }else if(job.kind==='expiry'){
    intro='The recorded trial period has ended. TradingView access may still be active.';
    instruction='Check for an extension or paid replacement first. If neither exists, remove trial access in TradingView and confirm expiry in RedWick.';
    label='Review trial expiry';
  }else if(job.kind==='support'){
    intro=issues[o.issue]||issues.other;
    instruction='Check the account and invite-only permissions, then follow up with the buyer at the email below. Mark setup complete only after they confirm.';
    label='Review help request';
  }
  const rows=[
    ['Buyer',o.email||'Verify in Razorpay'],['TradingView',o.username||'Awaiting verification'],
    ['Plan',review?'Verify product':plan],['Amount',money(o.amount)],['Payment ID',o.id],
    ['Payment recorded',o.paidAt?dateIST(o.paidAt):'Check Razorpay']
  ];
  if(o.due&&pending.includes(o.stage))rows.push(['Activation target',dateIST(o.due)]);
  if(o.ends)rows.push(['Trial end',dateIST(o.ends)]);
  if(job.kind==='support')rows.push(['Help requested',dateIST(Date.parse(job.due_at))]);
  const url='https://proplogai.com/admin/redwick'+(job.id?'?alert='+encodeURIComponent(job.id):'');
  const subject='[RedWick] '+title;
  const footer='Gold Pulse · Admin notification · Sign in to review this order.';
  const text=[title,intro,rows.map(([k,v])=>k+'  '+v).join('\n'),instruction,label+'  '+url,footer].join('\n\n');
  const html='<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width,initial-scale=1"></head>'+
    '<body style="margin:0;background:#f3f2ef;color:#191e26;font:15px/1.55 Arial,sans-serif">'+
    '<div style="max-width:560px;padding:20px 12px;margin:auto"><div style="background:white;border-radius:14px;overflow:hidden">'+
    '<div style="background:#17191e;color:white;border-bottom:3px solid #e5b860;padding:18px 22px">'+
    '<img src="https://proplogai.com/redwick/logo.png" width="36" height="36" alt="" style="vertical-align:middle;border-radius:50%;margin-right:10px">'+
    '<b>RED<span style="color:#ff746a">WICK</span></b> &nbsp; <span style="color:#ced0d6;font-size:12px">Gold Pulse · Admin</span></div>'+
    '<div style="padding:22px"><h1 style="font-size:24px;line-height:1.25;margin:0 0 12px">'+escape(title)+'</h1><p>'+escape(intro)+'</p>'+
    '<table role="presentation" width="100%" style="table-layout:fixed;background:#f7f6f3;border-radius:8px;font-size:13px;padding:8px">'+
    rows.map(([k,v])=>'<tr><td width="34%" style="padding:5px;color:#565d69">'+escape(k)+'</td>'+
      '<td style="text-align:right;padding:5px;overflow-wrap:anywhere;word-break:break-word"><b>'+escape(v)+'</b></td></tr>').join('')+
    '</table><p>'+escape(instruction)+'</p><a style="display:inline-block;background:#f0c572;color:#18191e;padding:12px 20px;border-radius:8px;font-weight:bold;text-decoration:none" href="'+escape(url)+'">'+escape(label)+'</a>'+
    '<p style="margin:22px 0 0;font-size:12px;color:#596270">'+footer+'</p></div></div></div></body></html>';
  return {html,text,subject};
}
