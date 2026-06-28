import { Link } from 'react-router-dom';
import { MarketOverview } from './MarketOverview';
import { TradeCard } from './TradeCard';
import { useDailyTradeSetups } from './useDailyTradeSetups';

export function DailyModePage() {
  const { setups, isLoading, isAnalyzing, isError, refetch, marketSession, riskLevel, validSetups } =
    useDailyTradeSetups();

  return (
    <div className="space-y-6">
      <Link
        to="/"
        className="inline-block text-sm text-slate-400 transition hover:text-emerald-400"
      >
        ← Top 300 Dashboard
      </Link>

      <MarketOverview
        marketSession={marketSession}
        validSetups={validSetups}
        riskLevel={riskLevel}
        analyzing={isAnalyzing && !isLoading}
      />

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-100">
            {marketSession.isPreviewingNextSession
              ? `${marketSession.sessionWeekday}'s Trade List`
              : "Today's Trade List"}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Long setups only — A+ filtered by trend, structure, volume &amp; risk/reward
          </p>
        </div>
        <button
          type="button"
          onClick={() => refetch()}
          disabled={isAnalyzing}
          className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-sm text-slate-300 transition hover:border-slate-600 hover:text-white disabled:opacity-50"
        >
          {isAnalyzing ? 'Analyzing…' : 'Refresh'}
        </button>
      </div>

      {isError && (
        <div className="rounded-lg border border-red-900/50 bg-red-950/30 px-4 py-3 text-sm text-red-400">
          Failed to load trade setups. Ensure backend is running on port 3001.
        </div>
      )}

      {isLoading ? (
        <LoadingState />
      ) : setups.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="space-y-4">
          {setups.map(({ stock, signal }) => (
            <TradeCard key={stock.symbol} stock={stock} signal={signal} />
          ))}
        </div>
      )}

      <p className="text-xs text-slate-600">
        Decision support only — not financial advice. Only trade setups passing all validation rules
        are shown.
      </p>
    </div>
  );
}

function LoadingState() {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/40 px-6 py-16 text-center">
      <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-slate-700 border-t-emerald-400" />
      <p className="mt-4 text-sm text-slate-400">Scanning top stocks for A+ setups…</p>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 px-6 py-16 text-center">
      <p className="text-lg font-bold uppercase tracking-widest text-amber-400/90">
        No High Quality Trades Today
      </p>
      <p className="mt-2 text-sm text-slate-500">Wait for setups — discipline over action.</p>
    </div>
  );
}
