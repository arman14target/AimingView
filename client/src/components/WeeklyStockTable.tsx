import type { WeeklyRankedStockRow, WeeklyRankingProgress } from '../types/weeklyOpportunity';
import { WeeklyStockRow } from './WeeklyStockRow';

interface WeeklyStockTableProps {
  stocks: WeeklyRankedStockRow[];
  loading?: boolean;
  computing?: boolean;
  progress?: WeeklyRankingProgress;
}

export function WeeklyStockTable({ stocks, loading, computing, progress }: WeeklyStockTableProps) {
  if (loading) {
    return (
      <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-12 text-center">
        <p className="text-slate-300">Starting weekly ranking scan…</p>
        <p className="mt-2 text-sm text-slate-500">Results stream in as stocks are scored</p>
        <div className="mx-auto mt-6 h-1.5 w-48 overflow-hidden rounded-full bg-slate-800">
          <div className="h-full w-1/3 animate-pulse rounded-full bg-emerald-500" />
        </div>
      </div>
    );
  }

  if (stocks.length === 0 && computing) {
    return (
      <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-12 text-center">
        <p className="text-slate-300">
          Scoring top 300… {progress ? `${progress.done}/${progress.total}` : ''}
        </p>
        <p className="mt-2 text-sm text-slate-500">Usually 1–3 minutes on first load</p>
      </div>
    );
  }

  if (stocks.length === 0) {
    return (
      <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-12 text-center text-slate-500">
        No weekly rankings available. Check API server and retry.
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900/60">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[900px] text-left">
          <thead>
            <tr className="border-b border-slate-800 text-xs uppercase tracking-wide text-slate-500">
              <th className="px-4 py-3 font-medium">Rank</th>
              <th className="px-4 py-3 font-medium">Ticker</th>
              <th className="hidden px-4 py-3 font-medium md:table-cell">Company</th>
              <th className="px-4 py-3 font-medium">Weekly Score</th>
              <th className="hidden px-4 py-3 font-medium lg:table-cell">Verdict</th>
              <th className="hidden px-4 py-3 font-medium xl:table-cell">Momentum</th>
              <th className="hidden px-4 py-3 font-medium xl:table-cell">Trend</th>
              <th className="px-4 py-3 font-medium">Price</th>
              <th className="px-4 py-3 font-medium">Change</th>
              <th className="hidden px-4 py-3 font-medium sm:table-cell">Volume</th>
              <th className="hidden px-4 py-3 font-medium md:table-cell">Confidence</th>
            </tr>
          </thead>
          <tbody>
            {stocks.map((stock) => (
              <WeeklyStockRow key={stock.symbol} stock={stock} />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
