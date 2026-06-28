import type { UsMarketSession } from './usMarketSession';

export type MarketRiskLevel = 'low' | 'medium' | 'high';

interface MarketOverviewProps {
  marketSession: UsMarketSession;
  validSetups: number;
  riskLevel: MarketRiskLevel;
  analyzing: boolean;
}

const RISK_STYLES: Record<MarketRiskLevel, { label: string; color: string; dot: string }> = {
  low: { label: 'Low Volatility', color: 'text-emerald-400', dot: 'bg-emerald-400' },
  medium: { label: 'Medium Volatility', color: 'text-amber-400', dot: 'bg-amber-400' },
  high: { label: 'High Volatility', color: 'text-red-400', dot: 'bg-red-400' },
};

export function MarketOverview({
  marketSession,
  validSetups,
  riskLevel,
  analyzing,
}: MarketOverviewProps) {
  const risk = RISK_STYLES[riskLevel];
  const { isOpen, sessionDateLabel, statusText, isPreviewingNextSession } = marketSession;

  const statusStyle = isOpen
    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
    : isPreviewingNextSession
      ? 'border-sky-500/30 bg-sky-500/10 text-sky-400'
      : 'border-amber-500/30 bg-amber-500/10 text-amber-400';

  const dotStyle = isOpen
    ? 'animate-pulse bg-emerald-400'
    : isPreviewingNextSession
      ? 'bg-sky-400'
      : 'bg-amber-400';

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-widest text-slate-500">
            Daily Trading Mode
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-100">
            {isPreviewingNextSession ? 'Next Session Decision Screen' : "Today's Decision Screen"}
          </h1>
        </div>
        <div className={`flex items-center gap-2 rounded-full border px-4 py-1.5 text-sm font-semibold ${statusStyle}`}>
          <span className={`h-2 w-2 rounded-full ${dotStyle}`} />
          {statusText}
        </div>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-3">
        <StatCard
          label={isPreviewingNextSession ? 'Next Session Date' : 'Date'}
          value={sessionDateLabel}
        />
        <StatCard
          label={isPreviewingNextSession ? 'Valid Setups (Next Session)' : 'Valid Setups Today'}
          value={analyzing ? '…' : String(validSetups)}
          highlight={validSetups > 0 ? 'green' : undefined}
        />
        <div className="rounded-lg border border-slate-800 bg-slate-950/50 px-4 py-3">
          <p className="text-[10px] font-medium uppercase tracking-wide text-slate-500">
            Market Risk Level
          </p>
          <div className="mt-1.5 flex items-center gap-2">
            <span className={`h-2 w-2 rounded-full ${risk.dot}`} />
            <span className={`text-lg font-semibold ${risk.color}`}>{risk.label}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string;
  highlight?: 'green';
}) {
  return (
    <div className="rounded-lg border border-slate-800 bg-slate-950/50 px-4 py-3">
      <p className="text-[10px] font-medium uppercase tracking-wide text-slate-500">{label}</p>
      <p
        className={`mt-1 text-lg font-semibold tabular-nums ${
          highlight === 'green' ? 'text-emerald-400' : 'text-slate-100'
        }`}
      >
        {value}
      </p>
    </div>
  );
}
