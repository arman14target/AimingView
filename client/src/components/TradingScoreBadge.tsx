import { getScoreLabel } from '../utils/calculateScore';

interface TradingScoreBadgeProps {
  score: number;
  compact?: boolean;
}

export function TradingScoreBadge({ score, compact }: TradingScoreBadgeProps) {
  const label = getScoreLabel(score);

  const styles = {
    high: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
    neutral: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
    avoid: 'bg-red-500/10 text-red-400 border-red-500/30',
  };

  const hint = label === 'high' ? 'High' : label === 'neutral' ? 'Neutral' : 'Avoid';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-semibold ${styles[label]} ${compact ? 'text-xs' : 'text-sm'}`}
      title={`${hint} · ${score}/100`}
    >
      <span>{score}</span>
      {!compact && <span className="text-[10px] font-normal uppercase opacity-80">{hint}</span>}
    </span>
  );
}
