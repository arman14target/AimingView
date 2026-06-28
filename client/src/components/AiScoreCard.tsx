import type { StockScoreResult } from '../types';
import { TradingScoreBadge } from './TradingScoreBadge';
import { getScoreQualityText, SCORE_WEIGHTS } from '../utils/calculateScore';

interface AiScoreCardProps {
  score: StockScoreResult | undefined;
  loading?: boolean;
}

const FACTORS: { key: keyof Pick<StockScoreResult, 'trendStrength' | 'levelProximity' | 'volumeStrength' | 'volatility' | 'riskReward'>; label: string; weight: number }[] = [
  { key: 'trendStrength', label: 'Trend', weight: SCORE_WEIGHTS.trendStrength },
  { key: 'levelProximity', label: 'Key levels', weight: SCORE_WEIGHTS.levelProximity },
  { key: 'volumeStrength', label: 'Volume', weight: SCORE_WEIGHTS.volumeStrength },
  { key: 'volatility', label: 'Volatility', weight: SCORE_WEIGHTS.volatility },
  { key: 'riskReward', label: 'Risk/reward', weight: SCORE_WEIGHTS.riskReward },
];

export function AiScoreCard({ score, loading }: AiScoreCardProps) {
  if (loading && !score) {
    return (
      <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
        <div className="h-4 w-32 animate-pulse rounded bg-slate-800" />
        <div className="mt-4 h-10 w-20 animate-pulse rounded-full bg-slate-800" />
      </div>
    );
  }

  if (!score) return null;

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-widest text-slate-500">
            AI Trading Score
          </p>
          <p className="mt-1 text-sm text-slate-400">{getScoreQualityText(score.total)}</p>
        </div>
        <TradingScoreBadge score={score.total} />
      </div>

      <div className="mt-5 space-y-3">
        {FACTORS.map(({ key, label, weight }) => (
          <ScoreBar key={key} label={label} value={score[key]} weight={weight} />
        ))}
      </div>

      <p className="mt-4 text-[10px] uppercase tracking-wide text-slate-600">
        Score basis: {score.scoringInterval} structure · same engine as Top 300
      </p>
    </div>
  );
}

function ScoreBar({ label, value, weight }: { label: string; value: number; weight: number }) {
  const color = value >= 80 ? 'bg-emerald-500' : value >= 50 ? 'bg-amber-500' : 'bg-red-500';

  return (
    <div>
      <div className="mb-1 flex justify-between text-xs">
        <span className="text-slate-400">
          {label}{' '}
          <span className="text-slate-600">({Math.round(weight * 100)}%)</span>
        </span>
        <span className="tabular-nums text-slate-300">{value}</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-slate-800">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}
