'use client';
import Link from 'next/link';

export default function ToolCard({
  title,
  subtitle,
  icon,
  href,
  color = 'linear-gradient(120deg, #a78bfa, #22d3ee)',
  tag,
  square = false,
}) {
  return (
    <Link
      href={href}
      className={'group relative overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] transition-all duration-300 hover:-translate-y-0.5 hover:border-white/20 hover:bg-white/[0.05] ' +
        (square ? 'flex aspect-square flex-col p-2.5 min-[480px]:p-4 sm:p-5' : 'block p-5')}
    >
      {/* Glow accent on hover */}
      <div
        className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full opacity-0 blur-3xl transition-opacity duration-300 group-hover:opacity-20"
        style={{ background: color }}
        aria-hidden="true"
      />

      <div className={'relative flex items-start ' + (square ? 'flex-col gap-1.5 min-[480px]:gap-3' : 'gap-4')}>
        <div
          className={'flex shrink-0 items-center justify-center border border-white/10 bg-white/5 transition-transform duration-300 group-hover:scale-105 ' + (square ? 'size-7 rounded-lg text-base min-[480px]:size-12 min-[480px]:rounded-xl min-[480px]:text-2xl' : 'size-12 rounded-xl text-2xl')}
          aria-hidden="true"
        >
          {icon}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3 className={'font-display font-semibold text-white ' + (square ? 'text-xs min-[480px]:text-base' : 'text-base')}>
              {title}
            </h3>
            {tag && (
              <span className={'rounded-md bg-emerald-400/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-400 ' + (square ? 'absolute right-0 top-0' : '')}>
                {tag}
              </span>
            )}
          </div>
          <p className={'mt-1 text-white/55 ' + (square ? 'text-[11px] leading-tight min-[480px]:text-sm min-[480px]:leading-snug' : 'text-sm leading-snug')}>
            {subtitle}
          </p>
        </div>
      </div>

      <div className={'relative items-center ' + (square ? 'mt-auto hidden justify-end pt-3 min-[480px]:flex' : 'mt-5 flex justify-between')}>
        {!square && <span
          className="font-mono text-xs uppercase tracking-wider text-white/40 transition-colors duration-300 group-hover:text-white/60"
        >
          Calculator
        </span>}
        <span
          className="inline-flex items-center gap-1 font-mono text-sm font-medium text-transparent bg-clip-text transition-transform duration-300 group-hover:translate-x-0.5"
          style={{ backgroundImage: color }}
        >
          Open →
        </span>
      </div>
    </Link>
  );
}
