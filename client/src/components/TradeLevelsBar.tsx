import type { TradeDirection } from '../types';
import { DirectionBadge } from './DirectionBadge';
import { formatMoney, formatPlain } from '../utils/formatMoney';

interface TradeLevelsBarProps {
  currentPrice: number;
  entry: number;
  stopLoss: number | null;
  takeProfit1: number | null;
  takeProfit2: number | null;
  direction: TradeDirection;
  currency: string;
}

function pctFromEntry(entry: number, level: number): number {
  if (entry === 0) return 0;
  return ((level - entry) / entry) * 100;
}

function formatPct(pct: number): string {
  const sign = pct > 0 ? '+' : '';
  return `${sign}${pct.toFixed(2)}%`;
}

export function TradeLevelsBar({
  currentPrice,
  entry,
  stopLoss,
  takeProfit1,
  takeProfit2,
  direction,
  currency,
}: TradeLevelsBarProps) {
  const items = [
    {
      label: 'Current Price',
      price: currentPrice,
      pct: pctFromEntry(entry, currentPrice),
      color: 'text-slate-300',
      border: 'border-slate-700',
      pctLabel: 'vs entry',
    },
    {
      label: 'Entry',
      price: entry,
      pct: 0,
      color: 'text-slate-100',
      border: 'border-emerald-500/30',
      pctLabel: 'at key level',
    },
    stopLoss != null && {
      label: 'Stop Loss',
      price: stopLoss,
      pct: pctFromEntry(entry, stopLoss),
      color: 'text-red-400',
      border: 'border-red-500/30',
      pctLabel: 'vs entry',
    },
    takeProfit1 != null && {
      label: 'TP1',
      price: takeProfit1,
      pct: pctFromEntry(entry, takeProfit1),
      color: 'text-sky-400',
      border: 'border-sky-500/30',
      pctLabel: 'vs entry',
    },
    takeProfit2 != null && {
      label: 'TP2',
      price: takeProfit2,
      pct: pctFromEntry(entry, takeProfit2),
      color: 'text-violet-400',
      border: 'border-violet-500/30',
      pctLabel: 'vs entry',
    },
  ].filter(Boolean) as Array<{
    label: string;
    price: number;
    pct: number;
    color: string;
    border: string;
    pctLabel: string;
  }>;

  if (items.length <= 1) return null;

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Suggested levels
          </p>
          <DirectionBadge direction={direction} size="lg" />
        </div>
        <span className="text-[10px] text-slate-600">% vs entry</span>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {items.map((item) => (
          <div
            key={item.label}
            className={`rounded-lg border bg-slate-950/50 px-3 py-2.5 ${item.border}`}
          >
            <p className="text-[10px] font-medium uppercase tracking-wide text-slate-500">
              {item.label}
            </p>
            <p className={`mt-1 text-lg font-semibold tabular-nums ${item.color}`}>
              {formatMoney(item.price, currency)}
            </p>
            <p
              className={`mt-0.5 text-xs tabular-nums ${
                item.label === 'Entry'
                  ? 'text-slate-500'
                  : item.pct >= 0
                    ? 'text-emerald-400/90'
                    : 'text-red-400/90'
              }`}
            >
              {item.label === 'Entry' ? item.pctLabel : formatPct(item.pct)}
            </p>
            <p className="mt-0.5 text-[10px] text-slate-600 tabular-nums">
              {formatPlain(item.price)} {currency}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
