import type { TradingChecklist as ChecklistType } from '../types';

interface TradeChecklistProps {
  checklist: ChecklistType;
  validTrade: boolean;
}

const ITEMS: { key: keyof Omit<ChecklistType, 'allValid'>; label: string }[] = [
  { key: 'trendAligned', label: 'Trend is clear (bullish or bearish)' },
  { key: 'atKeyLevel', label: 'Price is at key level' },
  { key: 'volumeConfirmation', label: 'Volume confirms direction' },
  { key: 'clearStopLoss', label: 'Stop loss is clearly defined' },
  { key: 'riskRewardValid', label: 'Risk/Reward >= 2' },
];

export function TradeChecklist({ checklist, validTrade }: TradeChecklistProps) {
  return (
    <div className="space-y-4">
      <ul className="space-y-2">
        {ITEMS.map(({ key, label }) => {
          const checked = checklist[key];
          return (
            <li key={key} className="flex items-center gap-3 text-sm">
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                  checked
                    ? 'border-emerald-500 bg-emerald-500/20 text-emerald-400'
                    : 'border-slate-700 text-slate-600'
                }`}
              >
                {checked ? '✓' : ''}
              </span>
              <span className={checked ? 'text-slate-200' : 'text-slate-500'}>{label}</span>
            </li>
          );
        })}
      </ul>

      {validTrade ? (
        <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-center">
          <p className="text-sm font-bold uppercase tracking-widest text-emerald-400">
            Trade Valid
          </p>
        </div>
      ) : (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-center">
          <p className="text-sm font-bold uppercase tracking-widest text-red-400">
            No Trade — Skip
          </p>
        </div>
      )}
    </div>
  );
}
