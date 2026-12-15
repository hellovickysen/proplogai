import { num, fmtCalendarPnl, pnlResult } from '@/lib/stats';

function PerformanceCell({ pnl = 0, count = 0, total = false }) {
  const color = total ? 'border-cyan-400/15 bg-cyan-400/[0.05]' : count > 0 ? 'border-white/10 bg-white/[0.03]' : 'border-transparent';
  return (
    <td className="px-0.5 py-4 text-center">
      <div className={'flex min-h-16 flex-col items-center justify-center rounded-xl border px-1 py-2 ' + color}>
        <span className={'whitespace-nowrap font-mono text-sm font-bold ' + (count > 0 ? pnlResult(pnl).text : 'text-white/15')}>
          {count > 0 ? fmtCalendarPnl(pnl) : '–'}
        </span>
        <span className="mt-1 whitespace-nowrap font-mono text-[11px] text-white/30">
          {count > 0 ? count + (count === 1 ? ' trade' : ' trades') : '\u00a0'}
        </span>
      </div>
    </td>
  );
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * Yearly Performance table — shows monthly P&L and trade count per year.
 * Server component, no client JS. Hidden on mobile.
 */
export default function YearlyPerformance({ trades }) {
  if (!trades || trades.length === 0) return null;

  /* ── Group trades by year → month ── */
  const grid = {};
  const years = new Set();

  for (const t of trades) {
    const raw = t.trade_date || (t.closed_at || t.created_at || '').slice(0, 10);
    if (!raw) continue;
    const d = new Date(raw + 'T00:00:00Z');
    const y = d.getUTCFullYear();
    const m = d.getUTCMonth();
    years.add(y);
    if (!grid[y]) grid[y] = {};
    if (!grid[y][m]) grid[y][m] = { pnl: 0, count: 0 };
    grid[y][m].pnl += num(t.pnl);
    grid[y][m].count += 1;
  }

  const sortedYears = [...years].sort((a, b) => b - a);

  return (
    <div className="hidden sm:block mt-8">
      <div className="rounded-2xl border border-white/10 bg-[#12121a] overflow-hidden">
        <div className="px-6 pt-5 pb-4">
          <h2 className="text-lg font-semibold text-white">Yearly Performance</h2>
        </div>

        <div className="overflow-x-auto px-4 pb-5">
          <table className="w-full min-w-[980px] table-fixed border-collapse">
            <thead>
              <tr>
                <th className="px-4 py-3 text-left font-mono text-xs uppercase tracking-wider text-white/30 w-16" />
                {MONTHS.map((m) => (
                  <th key={m} className="px-2 py-3 text-center font-mono text-xs uppercase tracking-wider text-white/35">
                    {m}
                  </th>
                ))}
                <th className="px-4 py-3 text-center font-mono text-xs uppercase tracking-wider text-cyan-400/60">
                  YTD
                </th>
              </tr>
            </thead>
            <tbody>
              {sortedYears.map((year) => {
                const row = grid[year] || {};
                let ytdPnl = 0;
                let ytdCount = 0;
                for (let m = 0; m < 12; m++) {
                  if (row[m]) {
                    ytdPnl += row[m].pnl;
                    ytdCount += row[m].count;
                  }
                }

                return (
                  <tr key={year} className="border-t border-white/5">
                    <td className="px-4 py-4 font-mono text-sm font-bold text-white/50">
                      {year}
                    </td>
                    {MONTHS.map((month, index) => (
                      <PerformanceCell key={month} pnl={row[index]?.pnl} count={row[index]?.count} />
                    ))}
                    <PerformanceCell pnl={ytdPnl} count={ytdCount} total />
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
