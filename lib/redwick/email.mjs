import { name, calendar2026, disclaimer } from './product.mjs';

const escape = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');

function waitlistConfirmation({row,site,url}) {
  const subject = 'Your '+name+' waitlist confirmation';
  const localName = row.email.split('@')[0];
  const greeting = 'Hi, '+localName.charAt(0).toUpperCase()+localName.slice(1);
  const intro = 'Thanks for joining the '+name+' waitlist. Your registration is confirmed.';
  const next = 'I’ll email you when TradingView access becomes available.';
  const reportUrl = site+'/redwick/RedWick-Gold-Pulse-v1-2026-Performance.pdf';
  const unsubscribe = site+'/api/redwick/unsubscribe?token='+encodeURIComponent(row.unsubscribe_token);
  const resources = 'For your reference, you can read the 2026 performance report and find our community channels on the GoldPulse page.';
  const footer = 'You received this email because you joined the GoldPulse waitlist.';
  const support = 'If you have a question, reply to this email.';
  return {
    to:[row.email], subject, reply_to:'support@proplogai.com',
    headers:{'List-Unsubscribe':'<'+unsubscribe+'>','List-Unsubscribe-Post':'List-Unsubscribe=One-Click'},
    text:[greeting,intro,next,resources,'2026 performance report (PDF): '+reportUrl,'RedWick community updates: '+url,support,
      'See you on the charts,\nVarun\nRedWick by PropLogAI',disclaimer,footer,'Unsubscribe '+unsubscribe,
      'Privacy notice '+site+'/redwick/privacy','Risk disclosure '+site+'/redwick/risk-disclaimer'].join('\n\n'),
    html:`<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(subject)}</title></head>
<body style="margin:0;background-color:#ffffff;color:#242424;font-family:Arial,Helvetica,sans-serif;-webkit-text-size-adjust:100%">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%"><tr><td align="center" style="padding:20px 20px 28px">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:560px;text-align:left;font-family:Arial,Helvetica,sans-serif">
<tr><td style="border-bottom:2px solid #cf9f52;padding:13px 0 12px"><strong style="font-size:17px;letter-spacing:-.3px;color:#202024">RED<span style="color:#c62e3a">WICK</span></strong> <span style="font-size:12px;color:#69676a">by PropLogAI</span></td></tr>
<tr><td style="padding-top:22px;color:#242424;font-size:15px;line-height:1.6">
<p style="margin:0 0 15px">${escape(greeting)}</p>
<p style="margin:0 0 15px">Thanks for joining the <strong>${escape(name)}</strong> waitlist. Your registration is confirmed.</p>
<p style="margin:0 0 15px">${escape(next)}</p>
<p style="margin:0 0 7px">${escape(resources)}</p>
<p style="margin:0 0 16px"><a href="${escape(reportUrl)}" style="color:#76521f;text-decoration:underline">2026 performance report (PDF)</a><br><a href="${escape(url)}" style="color:#76521f;text-decoration:underline">RedWick community updates</a></p>
<p style="margin:0 0 17px">${escape(support)}</p>
<p style="margin:0 0 23px">See you on the charts,<br><strong>Varun</strong><br>RedWick by PropLogAI</p>
</td></tr><tr><td style="padding-top:13px;border-top:1px solid #e6e2da;font-size:12px;line-height:1.6;color:#69676a">
<p style="margin:0 0 7px">Trading involves risk of loss. ${escape(disclaimer)}</p>
<p style="margin:0 0 7px">${escape(footer)} <a href="${escape(unsubscribe)}" style="color:#76521f;text-decoration:underline">Unsubscribe</a></p>
<a href="${site}/redwick/privacy" style="color:#76521f;text-decoration:underline">Privacy notice</a> &nbsp;·&nbsp; <a href="${site}/redwick/risk-disclaimer" style="color:#76521f;text-decoration:underline">Risk disclosure</a>
</td></tr></table></td></tr></table></body></html>`,
  };
}

export function indicatorEmail({row, launch, site, url, heroImage = site+'/redwick/gold-candles-email.png'}) {
  if (!launch) return waitlistConfirmation({row,site,url});
  const unsubscribe = site+'/api/redwick/unsubscribe?token='+encodeURIComponent(row.unsubscribe_token);
  const subject = name+' is live — your launch discount';
  const preview = 'Your personal GoldPulse link is ready.';
  const reportUrl = site+'/redwick/RedWick-Gold-Pulse-v1-2026-Performance.pdf';
  const intro = 'You joined the waitlist for '+name+'. The indicator is now available on TradingView.';
  const detail = 'GoldPulse marks the entry, stop-loss and target on your XAUUSD chart. GoldPulse supports free and paid TradingView plans.';
  const record = calendar2026.trades+' trades in 2026 · '+calendar2026.wins+' wins · '+calendar2026.losses+' losses · '+calendar2026.breakevenTrades+' breakeven.';
  const consistency = calendar2026.losingMonths+' losing months in 2026';
  const completedMonths = calendar2026.months.slice(0,-1);
  const monthNote = completedMonths.filter(month=>month.net>0).length+' of '+completedMonths.length+' completed months profitable. December is ongoing.';
  const activity = 'Day accuracy: '+calendar2026.dayAccuracy+' · Average holding time: '+calendar2026.averageHoldingTime;
  const eod = 'Max EOD drawdown: '+calendar2026.eod.toFixed(2)+' pips';
  const floating = 'Max estimated floating drawdown: '+calendar2026.intraday.toFixed(2)+' pips';
  const costs = 'Trading costs and actual fills can affect results.';
  const amount = '₹'+row.offer_inr.toLocaleString('en-IN');
  const offer = 'Your personal discount '+row.discount_code+' is already applied. Use your waitlist email at checkout, then reply with your payment ID and TradingView username for activation.';
  const cta = 'Get GoldPulse V1 for '+amount;
  const footer = 'You joined the RedWick waitlist at PropLogAI. Trading involves risk of loss.';
  return {
    to:[row.email], subject, reply_to:'support@proplogai.com',
    headers:{'List-Unsubscribe':'<'+unsubscribe+'>','List-Unsubscribe-Post':'List-Unsubscribe=One-Click'},
    text:[subject,intro,detail,'XAUUSD simulated backtest · '+calendar2026.period,
      calendar2026.net+' net pips in 2026 · '+calendar2026.winRate+' win rate · '+calendar2026.profitFactor+' profit factor. '+record,
      consistency+'. '+monthNote,activity,eod+' · '+floating,costs+' '+disclaimer,'Download 2026 performance report (PDF): '+reportUrl,
      offer,cta+' '+url,'See you on the charts,\nVarun / RedWick',footer,'Unsubscribe '+unsubscribe,
      'GoldPulse privacy notice '+site+'/redwick/privacy','Trading risk disclosure '+site+'/redwick/risk-disclaimer'].join('\n\n'),
    html:`<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark"><meta name="supported-color-schemes" content="dark"><title>${subject}</title>
<style>
body,table,td,a {font-family:Arial,Helvetica,sans-serif}table{border-spacing:0;mso-table-lspace:0pt;mso-table-rspace:0pt}img{border:0;outline:none;text-decoration:none}
@media(max-width:600px){
.shell{padding:0!important}.email{width:100%!important;border:0!important;border-radius:0!important}
.pad{padding-left:21px!important;padding-right:21px!important}
.head{padding-top:17px!important;padding-bottom:17px!important}
.heroCopy{width:68%!important;padding:26px 0 22px 21px!important}
.heroArt{width:32%!important}
.hero h1{font-size:32px!important;letter-spacing:-1.2px!important}
.eyebrow{font-size:10px!important;letter-spacing:1.55px!important}
.bodycopy{font-size:15px!important;line-height:24px!important}
.metricValue{font-size:19px!important}
.metricLabel{font-size:11px!important}
.badge{font-size:10px!important;letter-spacing:1px!important}
.btn{display:block!important;text-align:center}
}
@media(max-width:365px){.hero h1{font-size:28px!important}.badge{display:none}}
</style></head>
<body bgcolor="#08090b" style="margin:0;padding:0;background-color:#08090b;color:#f7f6f3;-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden">${escape(preview)}</div>
<table role="presentation" border="0" cellpadding="0" cellspacing="0" align="center" width="100%" bgcolor="#08090b" style="width:100%;background-color:#08090b"><tr><td align="center" valign="top" class="shell" style="padding:26px 0">
<!--[if mso]><table role="presentation" align="center" width="640" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->
<table role="presentation" border="0" cellpadding="0" cellspacing="0" align="center" class="email" width="640" bgcolor="#101114" style="width:100%;max-width:640px;margin:0 auto;background-color:#101114;border:1px solid #39352f;overflow:hidden;border-radius:19px">
<tr><td style="height:3px;background:#e4b66c;font-size:0;line-height:0"></td></tr>
<tr><td class="pad head" style="padding:19px 38px;border-bottom:1px solid #302e2a">
<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="width:100%;table-layout:fixed"><tr>
<td align="left" valign="middle" width="65%" style="width:65%">
<table role="presentation" border="0" cellpadding="0" cellspacing="0" align="left" style="table-layout:auto"><tr>
<td align="left" valign="middle" width="60" style="width:60px"><img src="${site}/redwick/logo.png" width="48" height="48" alt="RW" style="display:block;width:48px;height:48px;border:0;border-radius:50%"></td>
<td align="left" valign="middle" style="font-size:20px;line-height:23px;font-weight:900;letter-spacing:-.6px;color:#fff;white-space:nowrap">RED<span style="color:#ff3949">WICK</span><br><span style="font-size:11px;line-height:15px;font-weight:400;color:#b8b8bf;letter-spacing:.3px">by PropLogAI</span></td>
</tr></table></td>
<td class="badge" width="35%" align="right" valign="middle" style="width:35%;color:#d5b884;letter-spacing:1.7px;font-size:11px;font-weight:bold;white-space:nowrap">GOLDPULSE V1</td>
</tr></table></td></tr>
<tr><td class="hero" align="left" valign="top" bgcolor="#101114" style="background-color:#101114">
<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="width:100%;table-layout:fixed"><tr>
<td class="heroCopy" align="left" valign="middle" width="60%" style="width:60%;padding:35px 0 27px 38px">
<div class="eyebrow" style="font-size:11px;line-height:16px;font-weight:700;letter-spacing:2px;color:#f4cb87">EARLY ACCESS</div>
<h1 style="font-size:48px;letter-spacing:-2px;line-height:1.06;color:#faf9f5;margin:15px 0 12px;font-weight:700">GoldPulse V1<br><span style="color:#f6cd86">is live.</span></h1>
<div style="font-size:14px;line-height:22px;color:#dfdee1">XAUUSD &nbsp;·&nbsp; TradingView indicator</div>
</td>
<td class="heroArt" width="40%" align="right" valign="middle" style="width:40%"><img src="${escape(heroImage)}" alt="" width="256" style="display:block;width:100%;max-width:256px;height:auto;border:0"></td>
</tr></table></td></tr>
<tr><td class="pad" style="padding:4px 38px 0">
<p class="bodycopy" style="font-size:16px;line-height:25px;color:#dddde1;margin:0 0 15px">${escape(intro)}</p>
<p class="bodycopy" style="font-size:16px;line-height:25px;color:#dddde1;margin:0 0 22px">${escape(detail)}</p>
<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" bgcolor="#191919" style="width:100%;background-color:#191919;border:1px solid #51412b;border-radius:12px">
<tr><td align="left" style="padding:17px 19px 4px;font-size:11px;line-height:16px;font-weight:bold;letter-spacing:1.6px;color:#f4cb87">XAUUSD · SIMULATED BACKTEST</td></tr>
<tr><td align="left" style="padding:0 19px 15px;font-size:13px;line-height:18px;color:#ccc">${calendar2026.period}</td></tr>
<tr><td align="left" style="padding:0 14px 15px">
<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="width:100%;table-layout:fixed"><tr>
<td align="left" valign="top" width="40%" style="width:40%;padding:0 5px"><div class="metricValue" style="color:#45e1b0;font-size:22px;line-height:28px;font-weight:bold;white-space:nowrap">${calendar2026.net}</div><div class="metricLabel" style="color:#ccc;font-size:13px;line-height:18px;margin-top:3px">Net pips · 2026</div></td>
<td align="center" valign="top" width="30%" style="width:30%;padding:0 4px"><div class="metricValue" style="color:#fff;font-size:22px;line-height:28px;font-weight:bold;white-space:nowrap">${calendar2026.winRate}</div><div class="metricLabel" style="color:#ccc;font-size:13px;line-height:18px;margin-top:3px">Win rate · 2026</div></td>
<td align="center" valign="top" width="30%" style="width:30%;padding:0 4px"><div class="metricValue" style="color:#fff;font-size:22px;line-height:28px;font-weight:bold;white-space:nowrap">${calendar2026.profitFactor}</div><div class="metricLabel" style="color:#ccc;font-size:13px;line-height:18px;margin-top:3px">Profit factor · 2026</div></td>
</tr></table></td></tr>
<tr><td align="center" bgcolor="#231d16" style="padding:12px 16px;background-color:#231d16;border-top:1px solid #51412b;border-bottom:1px solid #51412b">
<div style="font-size:19px;line-height:24px;font-weight:bold;color:#f6cd86">${escape(consistency)}</div>
<div style="font-size:12px;line-height:18px;color:#ded5c7;margin-top:3px">${escape(monthNote)}</div>
</td></tr>
<tr><td align="left" style="padding:14px 19px 8px;font-size:13px;line-height:20px;color:#ccccd2">${escape(record)}<br>${escape(activity)}</td></tr>
<tr><td align="left" style="padding:5px 19px 13px;font-size:13px;line-height:21px;color:#ccccd2"><strong style="color:#f6cd86">${escape(eod)}</strong><br>${escape(floating)}</td></tr>
<tr><td align="left" style="border-top:1px solid #393631;padding:12px 19px 0;font-size:12px;line-height:18px;color:#ccccd2">${escape(costs)}<br><strong style="color:#f7d594">${disclaimer}</strong></td></tr>
<tr><td align="center" style="padding:14px 19px 18px">
<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="width:100%"><tr><td align="center" bgcolor="#2a2318" style="background-color:#2a2318;border:1px solid #9c7945;border-radius:7px">
<a href="${escape(reportUrl)}" style="display:block;padding:12px 10px;color:#f6cd86;text-decoration:none;font-weight:bold;font-size:14px;line-height:20px;text-align:center">Download 2026 performance report (PDF) &nbsp; ↓</a>
</td></tr></table></td></tr>
</table>
<p class="bodycopy" style="font-size:16px;line-height:25px;color:#dddde1;margin:21px 0">${escape(offer)}</p>
<a class="btn" href="${escape(url)}" style="display:inline-block;border-radius:8px;background:#f5ca82;color:#1d160c;font-weight:700;padding:15px 25px;text-decoration:none;font-size:16px">${escape(cta)} &nbsp; →</a>
<p style="margin:22px 0 26px;color:#f1e6d6;font-size:15px;line-height:22px">See you on the charts,<br><strong>Varun</strong> &nbsp;<span style="color:#aaaab2">/ &nbsp;RedWick</span></p>
</td></tr>
<tr><td class="pad" style="padding:20px 38px 23px;border-top:1px solid #302f2e;background:#0d0e10;color:#b6b6bd;font-size:12px;line-height:19px">
Questions? <a href="mailto:support@proplogai.com" style="color:#f4cd87">Reply to this email</a> &nbsp;·&nbsp; <a href="${site}/redwick#performance" style="color:#f4cd87">Review the backtest</a>
<div style="margin-top:10px">${footer} <a href="${escape(unsubscribe)}" style="color:#c5c5cb">Unsubscribe</a></div>
<div style="margin-top:8px"><a href="${site}/redwick/privacy" style="color:#f4cd87">Privacy notice</a> &nbsp;·&nbsp; <a href="${site}/redwick/risk-disclaimer" style="color:#f4cd87">Risk disclosure</a></div>
</td></tr></table><!--[if mso]></td></tr></table><![endif]--></td></tr></table></body></html>`,
  };
}
