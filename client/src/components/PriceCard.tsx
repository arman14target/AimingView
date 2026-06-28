import type { StockQuote } from '../types';
import { formatMoney } from '../utils/formatMoney';

interface PriceCardProps {
  quote: StockQuote | undefined;
  loading: boolean;
}

function formatVolume(vol: number) {
  if (vol >= 1_000_000) return `${(vol / 1_000_000).toFixed(1)}M`;
  if (vol >= 1_000) return `${(vol / 1_000).toFixed(1)}K`;
  return vol.toString();
}

export function PriceCard({ quote, loading }: PriceCardProps) {
  if (loading && !quote) {
    return (
      <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-6 animate-pulse">
        <div className="h-8 w-32 rounded bg-slate-800" />
        <div className="mt-4 h-4 w-48 rounded bg-slate-800" />
      </div>
    );
  }

  if (!quote) return null;

  const isUp = quote.change >= 0;

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-medium text-slate-300">{quote.name}</h2>
          <p className="text-sm text-slate-500">{quote.symbol}</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-xs font-medium text-slate-300">
            {quote.currency}
          </span>
          <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-xs text-slate-400">
            {quote.source}
          </span>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-end gap-4">
        <span className="text-4xl font-bold tracking-tight text-slate-100">
          {formatMoney(quote.price, quote.currency)}
        </span>
        <span className={`text-lg font-semibold ${isUp ? 'text-emerald-400' : 'text-red-400'}`}>
          {isUp ? '+' : ''}
          {quote.changePercent.toFixed(2)}%
        </span>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Stat label="Open" value={formatMoney(quote.open, quote.currency)} />
        <Stat label="High" value={formatMoney(quote.high, quote.currency)} />
        <Stat label="Low" value={formatMoney(quote.low, quote.currency)} />
        <Stat label="Volume" value={formatVolume(quote.volume)} />
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-0.5 font-medium text-slate-200">{value}</p>
    </div>
  );
}
