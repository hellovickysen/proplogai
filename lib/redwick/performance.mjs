// Trades are ordered by session, with integer hundredths of a pip to avoid rounding drift.
export function performance(trades) {
  const curve = [['2025-01-01',0]];
  const months = Array(12).fill(null);
  let total=0, balance=0, peak=0, eod=0, intraday=0, floating=0, day=0, worstDay=0;
  let wins=0, losses=0, streak=0, winStreak=0, lossStreak=0, buy=0, sell=0, grossWin=0, grossLoss=0;
  trades.forEach(([date,pips,adverse,isBuy],i)=>{
    total+=pips;
    curve.push([date,total/100]);
    if (!date.startsWith('2026-')) return;
    const index=Number(date.slice(5,7))-1;
    months[index]=(months[index] ?? 0)+pips;
    if (isBuy) buy+=pips;
    else sell+=pips;
    if (pips>0) {
      wins++;
      grossWin+=pips;
      streak=Math.max(0,streak)+1;
      winStreak=Math.max(winStreak,streak);
    } else {
      losses++;
      grossLoss-=pips;
      streak=Math.min(0,streak)-1;
      lossStreak=Math.max(lossStreak,-streak);
    }
    // Open trade risk is measured against the previous highest session close.
    intraday=Math.max(intraday,peak-balance+adverse);
    floating=Math.max(floating,adverse);
    balance+=pips;
    day+=pips;
    if (trades[i+1]?.[0]!==date) {
      worstDay=Math.max(worstDay,-day);
      day=0;
      peak=Math.max(peak,balance);
      eod=Math.max(eod,peak-balance);
    }
  });
  return {curve,months:months.map(v=>v===null?null:v/100),eod:eod/100,intraday:intraday/100,
    floating:floating/100,worstDay:worstDay/100,buy:buy/100,sell:sell/100,winStreak,lossStreak,
    wins,losses,net:balance/100,profitFactor:(grossWin/grossLoss).toFixed(2)};
}
