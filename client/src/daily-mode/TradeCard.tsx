import { Link } from 'react-router-dom';
import type { TopStockRow } from '../types';
import { TradingScoreBadge } from '../components/TradingScoreBadge';
import { DirectionBadge } from '../components/DirectionBadge';
import { TradeChecklist } from './TradeChecklist';
import { formatMoney } from '../utils/formatMoney';
import { formatRiskReward } from '../utils/riskReward';
import type { TradeSignalResult } from './TradeSignalEngine';

interface TradeCardProps {
  stock: TopStockRow;
  signal: TradeSignalResult;
}

const CONFIDENCE_STYLES = {
  HIGH: 'text-emerald-400',
  MEDIUM: 'text-amber-400',
  LOW: 'text-slate-500',
} as const;

export function TradeCard({ stock, signal }: TradeCardProps) {
  const changeColor = stock.changePercent >= 0 ? 'text-emerald-400' : 'text-red-400';

  return (
    <article className="rounded-xl border border-slate-800 bg-slate-900/60 overflow-hidden">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 px-5 py-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              to={`/stock/${encodeURIComponent(stock.symbol)}`}
              state={{
                name: stock.name,
                listScore: stock.score,
                isin: stock.isin,
                eurSymbol: stock.eurSymbol,
              }}
              className="text-xl font-bold text-slate-100 transition hover:text-emerald-400"
            >
              {stock.symbol}
            </Link>
            <TradingScoreBadge score={signal.score} />
            <DirectionBadge direction={signal.signal} size="lg" />
          </div>
          <p className="mt-0.5 text-sm text-slate-500">{stock.name}</p>
        </div>
        <div className="text-right">
          <p className="text-xl font-semibold tabular-nums text-slate-100">
            {formatMoney(stock.price, stock.currency)}
          </p>
          <p className={`text-sm tabular-nums ${changeColor}`}>
            {stock.changePercent >= 0 ? '+' : ''}
            {stock.changePercent.toFixed(2)}%
          </p>
        </div>
      </div>

      <div className="grid gap-5 p-5 lg:grid-cols-2">
        <div className="space-y-4">
          <h3 className="text-xs font-medium uppercase tracking-widest text-slate-500">
            Trade Signal
          </h3>

          <div className="grid grid-cols-2 gap-3">
            <SignalField label="Direction">
              <DirectionBadge direction={signal.signal} size="md" />
            </SignalField>

            <SignalField label="Confidence">
              <span className={`text-sm font-semibold ${CONFIDENCE_STYLES[signal.confidence]}`}>
                {signal.confidence}
              </span>
            </SignalField>
          </div>

          <div className="space-y-2 rounded-lg border border-slate-800 bg-slate-950/50 p-4">
            <LevelRow
              label="Entry Zone"
              value={
                signal.entryZone
                  ? `${formatMoney(signal.entryZone.low, stock.currency)} – ${formatMoney(signal.entryZone.high, stock.currency)}`
                  : '—'
              }
            />
            <LevelRow
              label="Stop Loss"
              value={signal.stopLoss != null ? formatMoney(signal.stopLoss, stock.currency) : '—'}
              color="red"
            />
            <LevelRow
              label="TP1 (1R)"
              value={signal.tp1 != null ? formatMoney(signal.tp1, stock.currency) : '—'}
              color="green"
            />
            <LevelRow
              label="TP2 (2R)"
              value={signal.tp2 != null ? formatMoney(signal.tp2, stock.currency) : '—'}
              color="green"
            />
            <LevelRow
              label="Risk/Reward"
              value={formatRiskReward(signal.riskRewardRatio)}
              highlight
            />
          </div>
        </div>

        <div>
          <h3 className="mb-4 text-xs font-medium uppercase tracking-widest text-slate-500">
            Validation Checklist
          </h3>
          <TradeChecklist checklist={signal.checklist} validTrade={signal.validTrade} />
        </div>
      </div>
    </article>
  );
}

function SignalField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-slate-800 bg-slate-950/50 px-3 py-2.5">
      <p className="text-[10px] font-medium uppercase tracking-wide text-slate-500">{label}</p>
      <div className="mt-1">{children}</div>
    </div>
  );
}

function LevelRow({
  label,
  value,
  color,
  highlight,
}: {
  label: string;
  value: string;
  color?: 'red' | 'green';
  highlight?: boolean;
}) {
  const textColor =
    color === 'red'
      ? 'text-red-400'
      : color === 'green'
        ? 'text-emerald-400'
        : highlight
          ? 'text-sky-400'
          : 'text-slate-200';

  return (
    <div className="flex justify-between gap-4 text-sm">
      <span className="text-slate-500">{label}</span>
      <span className={`font-medium tabular-nums ${textColor}`}>{value}</span>
    </div>
  );
}
