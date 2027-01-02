import {plans,dateIST,money} from './access.mjs';

export const subjects={
  paid:'We received your Gold Pulse payment',
  missing:'Payment received · Add your TradingView username',
  remind:'One detail is missing for Gold Pulse access',
  delay:'An update on your Gold Pulse access',
  active:'Access granted · How to add Gold Pulse to TradingView',
  guide:'Your Gold Pulse setup guide',
  subscription:'Your Gold Pulse subscription is confirmed',
  check:'Can you see Gold Pulse on your chart?',
  help:'We received your Gold Pulse support request',
  ending:'Your Gold Pulse trial ends in three days',
  ended:'Your Gold Pulse trial has ended'
};
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export function serviceMail(o,kind,token){
  const action='https://proplogai.com/redwick/access#'+encodeURIComponent(token);
  const support='support@proplogai.com';
  const ref='…'+o.id.slice(-6);
  const trial=o.plan==='trial';
  const payment=[['Plan',plans[o.plan]],['Amount paid',money(o.amount)],['Payment recorded',dateIST(o.paidAt)],['Reference',ref]];
  const account=[['TradingView',o.username],['Plan',plans[o.plan]]];
  const timing='We aim to activate access within 48 hours on business days after we verify your payment and TradingView username.';
  const noCharge='Your ₹99 trial is a one-time purchase. It won’t renew or start a subscription.';
  const guide=[
    'Sign in to TradingView as '+o.username+'.',
    'Open an XAUUSD chart and select Indicators.',
    'Choose Invite-only scripts and select RedWick Gold Pulse.',
    'Close the menu and check that Gold Pulse appears on your chart.'
  ];
  const setup=['active','guide'].includes(kind);
  const billing='Your '+plans[o.plan].toLowerCase()+' subscription renews at '+money(o.amount)+' per '+(o.plan==='monthly'?'month':'year')+' for up to '+(o.plan==='monthly'?'60 monthly':'5 yearly')+' charges unless cancelled earlier. Reply for billing or cancellation help.';
  const guideDetail='If the script is missing, check the username above and refresh the chart. You can request help below.';
  const messages={
    paid:()=>['Payment received','Thanks for your payment. We’ll check your TradingView username and email you when your invite-only access is ready.',payment.concat([['TradingView',o.username]]),timing+(trial?' Your 10 days start when we activate access.':''),'Check my details'],
    missing:()=>['One detail before we start','We received your payment. Please enter your TradingView username exactly as it appears on your profile.',payment,timing+(trial?' Your trial hasn’t started yet.':''),'Add my username'],
    remind:()=>['Your access is waiting','We still need the username from your TradingView profile to add Gold Pulse to the correct account.',[['Order reference',ref]],'Already sent it to support? You can reply to this email if you need help.','Add my username'],
    delay:()=>['We’re still setting up access','Your payment is confirmed. We’re sorry the TradingView invitation is taking longer than expected.',account,(trial?'Your 10 days haven’t started. ':'')+'We’ll email you as soon as access is ready. Reply if you need help with this order.','Contact support'],
    active:()=>['Access granted','Gold Pulse is ready on your TradingView account.',account.concat([['Activated',dateIST(o.started)]],trial?[['Trial ends',dateIST(o.ends)]]:[]),guideDetail+(trial?' '+noCharge:''),'Confirm setup or get help'],
    guide:()=>['Add Gold Pulse to your chart','Use the TradingView account below to open the indicator.',account.concat(trial?[['Trial ends',dateIST(o.ends)]]:[]),guideDetail,'Confirm setup or get help'],
    subscription:()=>['Subscription confirmed','We received your first payment. We’ll verify your TradingView username and email your setup guide once we grant access.',payment.concat([['TradingView',o.username]]),timing+' '+billing,'Check my details'],
    check:()=>['How did setup go?','If you’ve added Gold Pulse to your XAUUSD chart, let us know. If the script is missing, we can help.',account,'Check that you’re signed in to the username above, then look under Indicators → Invite-only scripts.','Confirm setup or get help'],
    help:()=>['We’ve got your request','Our team will check your TradingView access and follow up by email.',[['Order reference',ref]],'Reply with the step where you got stuck. Please leave passwords and account balances out.','Contact support'],
    ending:()=>['Your trial is ending','Your Gold Pulse trial ends on '+dateIST(o.ends)+'.',account,noCharge+' No action is needed. If your access dates look wrong, reply to this email.','Contact support'],
    ended:()=>['Your trial has ended','Your 10-day Gold Pulse trial ended on '+dateIST(o.ends)+'.',account,noCharge+' Thank you for trying Gold Pulse.','Contact support']
  };
  const [title,intro,rows,body,label]=messages[kind]();
  const combined=kind==='active'&&!o.manual&&!o.mail.some(m=>['paid','subscription','missing'].includes(m.kind)&&m.state==='accepted');
  const detail=body+(!trial&&(kind==='missing'||combined)?' '+billing:'');
  if(['active','subscription','missing'].includes(kind)&&!trial&&o.nextCharge>(o.started||o.paidAt))rows.push(['Next scheduled charge',dateIST(o.nextCharge)]);
  if(combined)rows.push(...payment.slice(1));
  const subject=kind==='subscription'?'Your '+plans[o.plan].toLowerCase()+' Gold Pulse subscription is confirmed':
    kind==='missing'&&!trial?'Subscription confirmed · Add your TradingView username':
    combined&&!trial?'Subscription confirmed · Your Gold Pulse access is ready':
    kind==='ending'?'Your Gold Pulse trial ends '+dateIST(o.ends):subjects[kind];
  const href=label==='Contact support'?'mailto:'+support:action;
  const footer='RedWick by PropLogAI · '+support;
  const safety='Never share a password, one-time code or card details.';
  const instructions=setup?['How to add Gold Pulse',...guide.map((step,i)=>(i+1)+'. '+step)].join('\n'):'';
  const steps=setup?'<h2 style="font-size:17px;margin:20px 0 8px">How to add Gold Pulse</h2><ol style="padding-left:22px;margin:0">'+guide.map(step=>'<li style="margin:5px 0">'+esc(step)+'</li>').join('')+'</ol>':'';
  const text=[title,intro,rows.map(([k,v])=>k+'  '+v).join('\n'),instructions,detail,label+'  '+href,safety,footer].filter(Boolean).join('\n\n');
  const html='<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width,initial-scale=1"></head>'+
    '<body style="margin:0;background:#f3f2ef;color:#1b2028;font:15px/1.6 Arial,sans-serif"><div style="display:none;max-height:0;overflow:hidden">'+esc(intro)+'</div>'+
    '<div style="max-width:552px;margin:0 auto;padding:20px 12px"><div style="background:#fff;border-radius:16px;overflow:hidden;border:1px solid #e4dfd6">'+
    '<div style="padding:18px 26px;background:#15171d;border-bottom:3px solid #d2a651;color:#fff"><img src="https://proplogai.com/redwick/logo.png" alt="" width="36" height="36" style="vertical-align:middle;margin-right:10px;border-radius:50%"><b style="letter-spacing:1px;font-size:18px">RED<span style="color:#ff6c61">WICK</span></b> <span style="color:#b5bac7;font-size:12px"> by PropLogAI</span></div>'+
    '<div style="padding:26px"><div style="font-size:11px;letter-spacing:2px;color:#845915;font-weight:bold">GOLD PULSE</div>'+
    '<h1 style="font-size:25px;line-height:1.2;letter-spacing:-.6px;margin:9px 0 15px">'+esc(title)+'</h1><p>'+esc(intro)+'</p>'+
    '<table role="presentation" width="100%" style="font-size:13px;background:#f7f6f3;border-radius:10px;padding:10px">'+
    rows.map(([k,v])=>'<tr><td style="color:#555f70;padding:5px">'+esc(k)+'</td><td style="text-align:right;overflow-wrap:anywhere;padding:5px"><strong>'+esc(v)+'</strong></td></tr>').join('')+
    '</table>'+steps+'<p>'+esc(detail)+'</p><a style="display:inline-block;padding:12px 19px;background:#edbf69;color:#181611;font-weight:bold;text-decoration:none;border-radius:8px" href="'+esc(href)+'">'+esc(label)+'</a>'+
    '<p style="margin-top:24px;font-size:12px;color:#596270">'+safety+'</p></div></div><p style="font-size:12px;text-align:center;color:#555c66">'+footer+'</p></div></body></html>';
  return {subject,text,html};
}
