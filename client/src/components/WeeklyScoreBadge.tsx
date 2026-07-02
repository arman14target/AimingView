import type { MasterVerdict } from '../types/weeklyOpportunity';
import { WEEKLY_SCORE_TIERS } from '../types/weeklyOpportunity';

interface WeeklyScoreBadgeProps {
  score: number;
  verdict?: MasterVerdict;
  compact?: boolean;
}

function verdictStyle(verdict: MasterVerdict | undefined, score: number) {
  if (verdict === 'Elite Weekly Setup' || score >= WEEKLY_SCORE_TIERS.elite) {
    return 'bg-emerald-500/15 text-emerald-400 border-emerald-500/40';
  }
  if (verdict === 'High Potential' || score >= WEEKLY_SCORE_TIERS.high) {
    return 'bg-sky-500/15 text-sky-400 border-sky-500/40';
  }
  if (verdict === 'Watchlist' || score >= WEEKLY_SCORE_TIERS.watchlist) {
    return 'bg-amber-500/10 text-amber-400 border-amber-500/30';
  }
  return 'bg-red-500/10 text-red-400 border-red-500/30';
}

function shortVerdict(verdict: MasterVerdict | undefined, score: number): string {
  if (verdict === 'Elite Weekly Setup' || score >= WEEKLY_SCORE_TIERS.elite) return 'Elite';
  if (verdict === 'High Potential' || score >= WEEKLY_SCORE_TIERS.high) return 'High';
  if (verdict === 'Watchlist' || score >= WEEKLY_SCORE_TIERS.watchlist) return 'Watch';
  return 'Weak';
}

export function WeeklyScoreBadge({ score, verdict, compact }: WeeklyScoreBadgeProps) {
  const hint = shortVerdict(verdict, score);

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-semibold ${verdictStyle(verdict, score)} ${compact ? 'text-xs' : 'text-sm'}`}
      title={`${verdict ?? hint} · ${score}/100`}
    >
      <span>{score}</span>
      {!compact && <span className="text-[10px] font-normal uppercase opacity-80">{hint}</span>}
    </span>
  );
}
