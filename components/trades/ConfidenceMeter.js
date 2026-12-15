export default function ConfidenceMeter({ value }) {
  const score = Number(value);
  if (!Number.isInteger(score) || score < 1 || score > 5) return null;

  const fill = score === 5 ? 'bg-emerald-400' : score >= 3 ? 'bg-orange-400' : 'bg-red-400';

  return (
    <div className="mb-4 flex items-center gap-2">
      <span aria-hidden="true" className="font-mono text-xs uppercase tracking-wider text-white/55">Confidence</span>
      <div role="meter" aria-label="Confidence" aria-valuemin={1} aria-valuemax={5} aria-valuenow={score}
        aria-valuetext={score + ' out of 5'} className="inline-flex h-4 items-end gap-[3px]">
        {[1, 2, 3, 4, 5].map(level => (
          <span key={level} aria-hidden="true" style={{ height: 4 + level * 2 }}
            className={'w-1.5 rounded-[2px] ' + (level <= score ? fill : 'bg-white/15')} />
        ))}
      </div>
      <span aria-hidden="true" className="text-xs tabular-nums text-white/65">{score}/5</span>
    </div>
  );
}
