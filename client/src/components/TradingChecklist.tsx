import type { TradeSetup } from '../types';
import { DirectionBadge } from './DirectionBadge';
import { getTrendLabel } from '../utils/trendDetection';
import { getVolumeRatio } from '../utils/volumeAnalysis';
import { formatPlain } from '../utils/formatMoney';
import type { Candle } from '../types';

interface TradingChecklistProps {
  setup: TradeSetup;
  currentPrice: number;
  candles: Candle[];
}

const CHECKLIST_ITEMS: { key: keyof TradeSetup['checklist']; label: string }[] = [
  { key: 'trendAligned', label: 'Trend aligned' },
  { key: 'atKeyLevel', label: 'At key level' },
  { key: 'volumeConfirmation', label: 'Volume confirmation' },
  { key: 'clearStopLoss', label: 'Clear invalidation (stop loss)' },
  { key: 'riskRewardValid', label: 'Risk/reward >= 2' },
];

export function TradingChecklist({ setup, currentPrice, candles }: TradingChecklistProps) {
  const volumeRatio = getVolumeRatio(candles);

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-sm font-medium uppercase tracking-wide text-slate-400">
          Trading Checklist
        </h3>
        <span
          className={`rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${
            setup.entryValid
              ? 'bg-emerald-500/20 text-emerald-400'
              : 'bg-red-500/20 text-red-400'
          }`}
        >
          {setup.entryValid ? 'Trade Valid' : 'No Trade — Skip'}
        </span>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Metric label="Trend" value={getTrendLabel(setup.trend)} />
          <div className="flex items-center justify-between text-sm">
            <span className="text-slate-500">Direction</span>
            <DirectionBadge direction={setup.tradeSignal} size="sm" />
          </div>
          <Metric
            label="Volume"
            value={`${setup.volumeLevel} (${volumeRatio.toFixed(1)}x avg)`}
          />
          <Metric
            label="R:R"
            value={setup.riskRewardRatio != null ? `${setup.riskRewardRatio.toFixed(2)}:1` : '—'}
          />
        </div>

        <div className="space-y-2">
          <Metric
            label="Stop Loss"
            value={setup.stopLoss != null ? formatPlain(setup.stopLoss) : '—'}
            highlight="red"
          />
          <Metric
            label="TP1"
            value={setup.takeProfit1 != null ? formatPlain(setup.takeProfit1) : '—'}
            highlight="green"
          />
          <Metric
            label="TP2"
            value={setup.takeProfit2 != null ? formatPlain(setup.takeProfit2) : '—'}
            highlight="green"
          />
          <Metric label="Entry" value={formatPlain(setup.entryPrice)} />
          <Metric label="Current" value={formatPlain(currentPrice)} />
        </div>
      </div>

      <ul className="mt-5 space-y-2 border-t border-slate-800 pt-4">
        {CHECKLIST_ITEMS.map(({ key, label }) => {
          const checked = setup.checklist[key];
          return (
            <li key={key} className="flex items-center gap-3 text-sm">
              <span
                className={`flex h-5 w-5 items-center justify-center rounded border ${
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

      <p className="mt-4 text-xs text-slate-600">
        Checklist uses 1M candles (Daily Mode engine). Chart interval only changes the price chart.
        Decision support only — not financial advice.
      </p>
    </div>
  );
}

function Metric({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string;
  highlight?: 'green' | 'red';
}) {
  const color =
    highlight === 'green'
      ? 'text-emerald-400'
      : highlight === 'red'
        ? 'text-red-400'
        : 'text-slate-200';

  return (
    <div className="flex justify-between text-sm">
      <span className="text-slate-500">{label}</span>
      <span className={`font-medium ${color}`}>{value}</span>
    </div>
  );
}
