import { Link } from 'react-router-dom';
import { StockTable } from '../components/StockTable';
import { useTopStocks } from '../hooks/useTopStocks';

export function Dashboard() {
  const { data: stocks = [], isLoading, isError, refetch, isFetching } = useTopStocks();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-100">Top 300 Trade Opportunities</h1>
          <p className="mt-1 text-sm text-slate-500">
            Long setups only · 200 US + 100 Europe · ranked by structure, levels, volume &amp; risk/reward
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            to="/weekly-rankings"
            className="rounded-lg border border-sky-500/40 bg-sky-500/10 px-4 py-2 text-sm font-medium text-sky-300 transition hover:border-sky-400/60 hover:bg-sky-500/15"
          >
            Weekly Swing Rankings
          </Link>
          <Link
            to="/daily-mode"
            className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-2 text-sm font-medium text-emerald-400 transition hover:border-emerald-500/60 hover:bg-emerald-500/15"
          >
            Enter Daily Trading Mode
          </Link>
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-sm text-slate-300 transition hover:border-slate-600 hover:text-white disabled:opacity-50"
          >
            {isFetching ? 'Refreshing…' : 'Refresh'}
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-3 text-xs text-slate-500">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-emerald-400" /> 80–100 High quality
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-amber-400" /> 50–79 Neutral
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-red-400" /> &lt;50 Avoid
        </span>
      </div>

      {isError && (
        <div className="rounded-lg border border-red-900/50 bg-red-950/30 px-4 py-3 text-sm text-red-400">
          Failed to load rankings. Ensure backend is running on port 3001.
        </div>
      )}

      <StockTable stocks={stocks} loading={isLoading} />

      <p className="text-xs text-slate-600">
        Click any row for full technical analysis. Scores are deterministic — not financial advice.
      </p>
    </div>
  );
}

export function DashboardNavHint() {
  return (
    <Link to="/" className="text-sm text-slate-400 transition hover:text-emerald-400">
      ← Top 300 Dashboard
    </Link>
  );
}
