import { name, backtest, disclaimer } from './product.mjs';

const escape = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');

export function indicatorEmail({row, launch, site, url}) {
  const unsubscribe = site+'/api/redwick/unsubscribe?token='+encodeURIComponent(row.unsubscribe_token);
  const subject = launch ? name+' is live — your launch discount' : 'You’re on the '+name+' waitlist';
  const preview = launch ? 'Your personal GoldPulse link is ready.' : 'Your launch discount is reserved. Explore two XAUUSD trade replays.';
  const intro = launch ? 'You joined the waitlist for '+name+'. The indicator is now available on TradingView.'
    : 'Thanks for joining the '+name+' waitlist. I built this TradingView indicator for prop firm traders who trade gold during the New York session.';
  const detail = 'GoldPulse marks the entry, stop-loss and target on your XAUUSD chart. Use the distance to the stop and your position size to estimate the risk, then compare it with your remaining daily loss limit. GoldPulse supports free and paid TradingView plans, including Premium.';
  const record = backtest.trades+' trades · '+backtest.wins+' wins · '+backtest.losses+' losses. The simulation assumes zero commission and slippage.';
  const amount = launch ? '₹'+row.offer_inr.toLocaleString('en-IN') : '';
  const offer = launch
    ? 'Your personal discount '+row.discount_code+' is already applied. Use your waitlist email at checkout, then reply with your payment ID and TradingView username for activation.'
    : 'I’ll email your personal discount link when GoldPulse launches. Until then, replay a New York buy and sell. Switch to “Candles only” to compare your entry with the indicator’s.';
  const cta = launch ? 'Get GoldPulse V1 for '+amount : 'Explore the trade replays';
  const footer = 'You joined the RedWick waitlist at PropLogAI. Trading involves risk of loss.';
  return {
    to:[row.email], subject, reply_to:'support@proplogai.com',
    headers:{'List-Unsubscribe':'<'+unsubscribe+'>','List-Unsubscribe-Post':'List-Unsubscribe=One-Click'},
    text:[subject,intro,detail,'New York simulated backtest · '+backtest.period,
      backtest.net+' net pips · '+backtest.winRate+' win rate · '+backtest.profitFactor+' profit factor. '+record,disclaimer,
      offer,cta+' '+url,'See you on the charts,\nVarun / RedWick',footer,'Unsubscribe '+unsubscribe,
      'GoldPulse privacy notice '+site+'/redwick/privacy','Trading risk disclosure '+site+'/redwick/risk-disclaimer'].join('\n\n'),
    html:`<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark"><title>${subject}</title>
<style>
body,table,td,a {font-family:Arial,Helvetica,sans-serif}table{border-spacing:0}img{border:0}
@media(max-width:600px){
.shell{padding:0!important}.email{border:0!important;border-radius:0!important}
.pad{padding-left:21px!important;padding-right:21px!important}
.head{padding-top:17px!important;padding-bottom:17px!important}
.hero{background-size:520px 215px!important;background-position:53% 0!important;padding-top:27px!important;padding-bottom:20px!important}
.hero h1{font-size:38px!important;letter-spacing:-1.65px!important}
.eyebrow{font-size:10px!important;letter-spacing:1.55px!important}
.bodycopy{font-size:15px!important;line-height:24px!important}
.metricValue{font-size:19px!important}
.metricLabel{font-size:11px!important}
.badge{font-size:10px!important;letter-spacing:1px!important}
.btn{display:block!important;text-align:center}
}
@media(max-width:365px){.hero h1{font-size:32px!important}.badge{display:none}.hero{background-position:60% 0!important}}
</style></head>
<body style="margin:0;background:#08090b;color:#f7f6f3">
<div style="display:none;max-height:0;overflow:hidden">${escape(preview)}</div>
<table role="presentation" width="100%"><tr><td align="center" class="shell" style="padding:26px 0">
<table role="presentation" class="email" width="100%" style="max-width:640px;background:#101114;border:1px solid #39352f;overflow:hidden;border-radius:19px">
<tr><td style="height:3px;background:#e4b66c;font-size:0;line-height:0"></td></tr>
<tr><td class="pad head" style="padding:19px 38px;border-bottom:1px solid #302e2a">
<table role="presentation" width="100%"><tr><td width="60"><img src="${site}/redwick/logo.png" width="48" height="48" alt="RW" style="display:block;border-radius:50%"></td>
<td style="font-size:20px;font-weight:900;letter-spacing:-.6px;color:#fff">RED<span style="color:#ff3949">WICK</span><br><span style="font-size:11px;font-weight:400;color:#b8b8bf;letter-spacing:.3px">by PropLogAI</span></td>
<td class="badge" align="right" style="color:#d5b884;letter-spacing:1.7px;font-size:11px;font-weight:bold">GOLDPULSE V1</td></tr></table></td></tr>
<tr><td class="pad hero" background="${site}/redwick/gold-candles.png" style="padding:35px 38px 27px;background-color:#101114;background-image:url('${site}/redwick/gold-candles.png');background-repeat:no-repeat;background-size:640px 264px;background-position:center top">
<div class="eyebrow" style="font-size:11px;line-height:16px;font-weight:700;letter-spacing:2px;color:#f4cb87">${launch?'EARLY ACCESS':'WAITLIST CONFIRMED'}</div>
<h1 style="font-size:48px;letter-spacing:-2px;line-height:1.06;color:#faf9f5;margin:15px 0 12px;font-weight:700">${launch?'GoldPulse V1':'You’re on the'}<br><span style="color:#f6cd86">${launch?'is live.':'GoldPulse list.'}</span></h1>
<div style="font-size:14px;line-height:22px;color:#dfdee1">XAUUSD &nbsp;·&nbsp; TradingView indicator</div>
</td></tr>
<tr><td class="pad" style="padding:4px 38px 0">
<p class="bodycopy" style="font-size:16px;line-height:25px;color:#dddde1;margin:0 0 15px">${escape(intro)}</p>
<p class="bodycopy" style="font-size:16px;line-height:25px;color:#dddde1;margin:0 0 22px">${escape(detail)}</p>
<table role="presentation" width="100%" style="background:#191919;border:1px solid #51412b;border-radius:12px">
<tr><td colspan="3" style="padding:17px 19px 4px;font-size:11px;font-weight:bold;letter-spacing:1.6px;color:#f4cb87">NEW YORK · SIMULATED BACKTEST</td></tr>
<tr><td colspan="3" style="padding:0 19px 15px;font-size:13px;color:#ccc">${backtest.period}</td></tr>
<tr><td class="metricValue" width="40%" style="padding:0 0 4px 15px;color:#45e1b0;font-size:22px;font-weight:bold;white-space:nowrap">${backtest.net}</td>
<td class="metricValue" width="30%" style="padding:0 0 4px 7px;color:#fff;font-size:22px;font-weight:bold;white-space:nowrap">${backtest.winRate}</td>
<td class="metricValue" width="30%" style="padding:0 7px 4px;color:#fff;font-size:22px;font-weight:bold;white-space:nowrap">${backtest.profitFactor}</td></tr>
<tr><td class="metricLabel" style="padding:0 0 15px 15px;color:#ccc;font-size:13px">Net pips</td><td class="metricLabel" style="padding:0 0 15px 7px;color:#ccc;font-size:13px">Win rate</td><td class="metricLabel" style="padding:0 7px 15px;color:#ccc;font-size:13px">Profit factor</td></tr>
<tr><td colspan="3" style="border-top:1px solid #393631;padding:13px 19px 15px;font-size:13px;line-height:20px;color:#ccccd2">${record}<br><strong style="color:#f7d594">${disclaimer}</strong></td></tr>
</table>
<p class="bodycopy" style="font-size:16px;line-height:25px;color:#dddde1;margin:21px 0">${escape(offer)}</p>
<a class="btn" href="${escape(url)}" style="display:inline-block;border-radius:8px;background:#f5ca82;color:#1d160c;font-weight:700;padding:15px 25px;text-decoration:none;font-size:16px">${escape(cta)} &nbsp; →</a>
<p style="margin:22px 0 26px;color:#f1e6d6;font-size:15px;line-height:22px">See you on the charts,<br><strong>Varun</strong> &nbsp;<span style="color:#aaaab2">/ &nbsp;RedWick</span></p>
</td></tr>
<tr><td class="pad" style="padding:20px 38px 23px;border-top:1px solid #302f2e;background:#0d0e10;color:#b6b6bd;font-size:12px;line-height:19px">
Questions? <a href="mailto:support@proplogai.com" style="color:#f4cd87">Reply to this email</a> &nbsp;·&nbsp; <a href="${site}/redwick#performance" style="color:#f4cd87">Review the backtest</a>
<div style="margin-top:10px">${footer} <a href="${escape(unsubscribe)}" style="color:#c5c5cb">Unsubscribe</a></div>
<div style="margin-top:8px"><a href="${site}/redwick/privacy" style="color:#f4cd87">Privacy notice</a> &nbsp;·&nbsp; <a href="${site}/redwick/risk-disclaimer" style="color:#f4cd87">Risk disclosure</a></div>
</td></tr></table></td></tr></table></body></html>`,
  };
}
