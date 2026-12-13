import { tipMessage } from '../lib/journal-tips.mjs';
import { accountWelcome } from '../lib/account-welcome.mjs';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { mail } from '../lib/branded-mail.mjs';
import { authTemplates } from '../lib/auth-mail.mjs';
import { series } from '../lib/newsletter-series.mjs';
import { toolMessage, coachMessage, transcript, resolved } from '../lib/email.js';
import { weeklyMessage } from '../lib/email-jobs.mjs';
import { refundMessage } from '../lib/refund-notice.mjs';
import { confirmationMessage } from '../lib/marketing-signup.mjs';
import { welcomeMessage } from '../lib/marketing-welcome.mjs';
import * as billing from '../lib/subscription-emails.js';

export function appExamples() {
  const ticket = {ticket_number:87,subject:'Updating a journal entry',category:'general_support',
    description:'Can I add a note after saving a trade?',created_at:'2026-12-12T08:32Z'};
  const payment = {amount:125000,currency:'INR',billingCycle:'Monthly',nextBillingDate:'2027-01-13'};
  return {
    'Account welcome':accountWelcome({user_metadata:{full_name:'Alex'}}),
    'Payment receipt':billing.buildPaymentReceiptEmail(payment),
    'Verification code':toolMessage('482961'),
    'Weekly review':weeklyMessage(12,9,'sample'),
    'Coach review':coachMessage(),
    'Trial ending':billing.buildTrialEndingEmail({trialEndsAt:'2026-12-16T12:00:00Z'}),
    'Payment failed':billing.buildPaymentFailedEmail({}),
    'Cancellation':billing.buildCancellationEmail({accessUntil:payment.nextBillingDate}),
    'Refund':refundMessage(payment),
    'Partner approval':billing.buildAffiliateApprovedEmail({name:'Alex',referralUsername:'alex',commissionPct:20}),
    'Support transcript':transcript(ticket,[{sender_role:'admin',message:'Yes. Open the trade in your journal, add your note and save it.',created_at:'2026-12-12T08:45Z'}]),
    'Ticket resolved':resolved(ticket),
    'Newsletter confirmation':confirmationMessage('https://proplogai.com/api/marketing/confirm/sample'),
    'Day 0 · Welcome':welcomeMessage('sample','demo@example.test','sample'),
  };
}

function exportPreview(directory,logo) {
  const auth = authTemplates();
  const campaigns = Object.fromEntries(series.map(i=>['Day '+i.day+' · '+i.topic,mail({
    subject:i.subject,category:'Weekly Trading Insights',title:i.subject,preview:i.preview,
    blocks:[i.body,{title:'Two-minute exercise',copy:i.prompt},i.close,'Varun · PropLogAI'],
    action:[i.button,i.url],footer:'Kit draft preview · Use the verified sender footer and unsubscribe link before sending.'
  })]));
  mkdirSync(join(directory,'supabase'),{recursive:true});
  const drafts = series.map(i=>['## Day '+i.day+' · '+i.topic,'**Subject**  '+i.subject,
    '**Preview**  '+i.preview,i.body,'**Two-minute exercise**',i.prompt,i.close,
    '['+i.button+']('+i.url+')','Varun · PropLogAI'].join('\n\n'));
  writeFileSync(join(directory,'campaign-copy.md'),['# Weekly Trading Insights',
    'Drafts for Kit. Day zero uses the existing welcome. Send each follow-up in place of that week’s newsletter. Keep the verified address and unsubscribe footer on every issue.',
    ...drafts].join('\n\n'));

  for(const [key,m] of Object.entries(auth)) writeFileSync(join(directory,'supabase',key+'.html'),m.html);
  writeFileSync(join(directory,'supabase','subjects.txt'),Object.entries(auth).map(([k,m])=>k+'   '+m.subject).join('\n'));
  const tips=Object.fromEntries(Object.entries({start:'First trade',note:'Missing note',coach:'Coach invitation',
    resume:'Short break',return:'Return to journal',help:'Setup help'}).map(([kind,name])=>
    [name,tipMessage(kind,'sample','Alex','Preview only · Mailing address omitted')]));
  const groups = {'App emails':appExamples(),'Personal journal tips':tips,'Proposed Kit series':campaigns,'Supabase Auth':auth};
  const messages = Object.values(groups).flatMap(group=>Object.values(group).map(({subject,html,text})=>({subject,html,text})));
  let index=0;
  const options=Object.entries(groups).map(([group,items])=>'<optgroup label="'+group+'">'+Object.keys(items).map(k=>
    '<option value="'+index+++'">'+k.replaceAll('_',' ')+'</option>').join('')+'</optgroup>').join('');
  const image = logo ? 'data:image/png;base64,'+readFileSync(logo).toString('base64') : 'https://proplogai.com/api/logo';
  const page = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>PropLogAI · Email previews</title><style>
*{box-sizing:border-box}body{margin:0;background:#090a12;color:#f7f7fe;font:15px/1.45 Arial,sans-serif}header{background:#17192a;border-bottom:1px solid #343651;padding:16px}
nav,section{margin:auto;max-width:940px;display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:10px}
select,button{font:inherit;border:1px solid #50516a;border-radius:8px;padding:10px 12px;color:white;background:#22253a;max-width:100%;cursor:pointer}
button[aria-pressed=true]{background:#b39af9;color:#08080f}strong{margin-right:auto}section{font-size:14px;color:#bec4da;padding:18px 12px 0}
iframe{border:0;display:block;width:100%;margin:auto;max-width:700px;height:1000px}small{display:block;text-align:center;color:#98a5c7;margin:10px 0}
</style><header><nav><strong>PropLogAI &nbsp; / &nbsp; Email previews</strong><select aria-label="Message">${options}</select>
<button aria-pressed="false">Mobile</button><button aria-pressed="false">Plain text</button><button aria-pressed="false">Hide logo</button></nav></header>
<section></section><iframe sandbox="allow-same-origin" title="Sample email"></iframe><small>Sample data only · Links disabled · No email will be sent</small>
<script>
const data=${JSON.stringify(messages).replaceAll('<','\\u003c')},logo=${JSON.stringify(image)};
const frame=document.querySelector('iframe'),select=document.querySelector('select'),[mobile,plain,hide]=document.querySelectorAll('button');
function draw(){
 const m=data[select.value];
 document.querySelector('section').textContent='Subject  ·  '+m.subject;
 frame.style.maxWidth=mobile.ariaPressed==='true'?'360px':'700px';
 plain.disabled=select.value>=${messages.length-Object.keys(auth).length};
 frame.srcdoc=(!plain.disabled && plain.ariaPressed==='true')?'<pre style="padding:20px;color:white;white-space:pre-wrap;overflow-wrap:anywhere;font:16px/1.6 Arial">'+m.text.replaceAll('&','&amp;').replaceAll('<','&lt;')+'</pre>':
 m.html.replace(/href="[^"]*"/g,'').replace('https://proplogai.com/api/logo',hide.ariaPressed==='true'?'data:,':logo).replace('{{ .Token }}','726941');
}
frame.onload=()=>{frame.style.height=frame.contentDocument.body.offsetHeight+48+'px'};
for(const b of [mobile,plain,hide])b.onclick=()=>{b.ariaPressed=b.ariaPressed==='true'?'false':'true';draw()};
select.onchange=draw;draw();
</script></html>`;
  writeFileSync(join(directory,'index.html'),page);
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  exportPreview(process.argv[2] || 'out/email',process.argv[3]);
}
