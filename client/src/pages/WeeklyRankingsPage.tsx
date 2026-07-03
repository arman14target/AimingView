import { Link } from 'react-router-dom';
import { WeeklyStockTable } from '../components/WeeklyStockTable';
import { useWeeklyTop300 } from '../hooks/useWeeklyTop300';
import { WEEKLY_SCORE_TIERS } from '../types/weeklyOpportunity';
import { marketDataProvider } from '../services/marketDataProvider';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

export function WeeklyRankingsPage() {
  const queryClient = useQueryClient();
  const { data, isLoading, isError, isFetching, refetch } = useWeeklyTop300();
  const [refreshing, setRefreshing] = useState(false);

  const stocks = data?.rows ?? [];
  const computing = data?.computing ?? isLoading;
  const progress = data?.progress;

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const fresh = await marketDataProvider.getTop300Weekly(true);
      queryClient.setQueryData(['top300-weekly'], fresh);
    } finally {
      setRefreshing(false);
      await refetch();
    }
  };

  const eliteCount = stocks.filter((s) => s.weeklyScore >= WEEKLY_SCORE_TIERS.elite).length;
  const highCount = stocks.filter(
    (s) => s.weeklyScore >= WEEKLY_SCORE_TIERS.high && s.weeklyScore < WEEKLY_SCORE_TIERS.elite
  ).length;

  return (
    <div className="space-y-6">
      <Link to="/" className="inline-block text-sm text-slate-400 transition hover:text-emerald-400">
        ← Top 300 Dashboard
      </Link>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-sky-500/80">
            3–10 trading day horizon
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-100">
            Weekly Swing Rankings
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Top 300 ranked by weekly trade opportunity score — best setups first
          </p>
        </div>
        <button
          type="button"
          onClick={() => void handleRefresh()}
          disabled={isFetching || refreshing}
          className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-sm text-slate-300 transition hover:border-slate-600 hover:text-white disabled:opacity-50"
        >
          {isFetching || refreshing ? 'Scoring…' : 'Force refresh'}
        </button>
      </div>

      {computing && (
        <div className="rounded-lg border border-sky-500/30 bg-sky-500/10 px-4 py-3 text-sm text-sky-200">
          {progress
            ? `Scoring stocks… ${progress.done}/${progress.total}`
            : 'Scoring weekly setups…'}
          {stocks.length > 0 && (
            <span className="ml-2 text-sky-300/80">({stocks.length} ranked so far)</span>
          )}
        </div>
      )}

      {!isLoading && stocks.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-3">
          <StatCard label="Stocks scored" value={String(stocks.length)} />
          <StatCard label="Elite setups (80+)" value={String(eliteCount)} accent="emerald" />
          <StatCard label="High potential (70+)" value={String(highCount)} accent="sky" />
        </div>
      )}

      <div className="flex flex-wrap gap-3 text-xs text-slate-500">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-emerald-400" /> 80–100 Elite
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-sky-400" /> 70–84 High Potential
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-amber-400" /> 55–69 Watchlist
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-red-400" /> &lt;55 Weak
        </span>
      </div>

      {isError && (
        <div className="rounded-lg border border-red-900/50 bg-red-950/30 px-4 py-3 text-sm text-red-400">
          Failed to load weekly rankings. Ensure backend is running on port 3001.
        </div>
      )}

      <WeeklyStockTable
        stocks={stocks}
        loading={isLoading && stocks.length === 0}
        computing={computing}
        progress={progress}
      />

      <p className="text-xs text-slate-600">
        Scores use momentum, trend, volume, relative strength vs S&amp;P 500, risk/reward, and market
        alignment. Click a row for full stock analysis. Not financial advice.
      </p>
    </div>
  );
}

function StatCard({
  label,
  value,
  accent = 'slate',
}: {
  label: string;
  value: string;
  accent?: 'emerald' | 'sky' | 'slate';
}) {
  const border =
    accent === 'emerald'
      ? 'border-emerald-500/30'
      : accent === 'sky'
        ? 'border-sky-500/30'
        : 'border-slate-800';

  return (
    <div className={`rounded-lg border bg-slate-900/50 px-4 py-3 ${border}`}>
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-bold tabular-nums text-slate-100">{value}</p>
    </div>
  );
}
