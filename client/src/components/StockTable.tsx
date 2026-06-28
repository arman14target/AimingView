import type { TopStockRow } from '../types';
import { StockRow } from './StockRow';

interface StockTableProps {
  stocks: TopStockRow[];
  loading?: boolean;
}

export function StockTable({ stocks, loading }: StockTableProps) {
  if (loading) {
    return (
      <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-12 text-center text-slate-500">
        Analyzing top 300 long setups…
      </div>
    );
  }

  if (stocks.length === 0) {
    return (
      <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-12 text-center text-slate-500">
        No stock data available. Check API server and retry.
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900/60">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-left">
          <thead>
            <tr className="border-b border-slate-800 text-xs uppercase tracking-wide text-slate-500">
              <th className="px-4 py-3 font-medium">Rank</th>
              <th className="px-4 py-3 font-medium">Ticker</th>
              <th className="hidden px-4 py-3 font-medium md:table-cell">Company</th>
              <th className="px-4 py-3 font-medium">Price</th>
              <th className="px-4 py-3 font-medium">Change</th>
              <th className="hidden px-4 py-3 font-medium sm:table-cell">Volume</th>
              <th className="px-4 py-3 font-medium">AI Score</th>
              <th className="hidden px-4 py-3 font-medium lg:table-cell">Trend</th>
            </tr>
          </thead>
          <tbody>
            {stocks.map((stock) => (
              <StockRow key={stock.symbol} stock={stock} />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
