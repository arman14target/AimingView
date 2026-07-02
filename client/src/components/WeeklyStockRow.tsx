import { useNavigate } from 'react-router-dom';
import type { WeeklyRankedStockRow } from '../types/weeklyOpportunity';
import { WeeklyScoreBadge } from './WeeklyScoreBadge';
import { formatMoney } from '../utils/formatMoney';

interface WeeklyStockRowProps {
  stock: WeeklyRankedStockRow;
}

function formatVolume(vol: number) {
  if (vol >= 1_000_000) return `${(vol / 1_000_000).toFixed(1)}M`;
  if (vol >= 1_000) return `${(vol / 1_000).toFixed(1)}K`;
  return vol.toString();
}

export function WeeklyStockRow({ stock }: WeeklyStockRowProps) {
  const navigate = useNavigate();
  const isUp = stock.changePercent >= 0;

  return (
    <tr
      onClick={() =>
        navigate(`/stock/${encodeURIComponent(stock.symbol)}`, {
          state: {
            name: stock.name,
            isin: stock.isin,
            eurSymbol: stock.eurSymbol,
            from: 'weekly-rankings',
          },
        })
      }
      className="cursor-pointer border-b border-slate-800/80 transition hover:bg-slate-800/40"
    >
      <td className="px-4 py-3 text-sm font-medium text-slate-500">#{stock.rank}</td>
      <td className="px-4 py-3">
        <div className="font-semibold text-emerald-400">{stock.symbol}</div>
        <div className="text-xs text-slate-500 sm:hidden">{stock.name}</div>
      </td>
      <td className="hidden px-4 py-3 text-sm text-slate-400 md:table-cell">{stock.name}</td>
      <td className="px-4 py-3">
        <WeeklyScoreBadge score={stock.weeklyScore} verdict={stock.verdict} compact />
      </td>
      <td className="hidden px-4 py-3 text-xs text-slate-400 lg:table-cell">{stock.verdict}</td>
      <td className="hidden px-4 py-3 text-sm text-slate-400 xl:table-cell">{stock.momentumLabel}</td>
      <td className="hidden px-4 py-3 text-sm text-slate-400 xl:table-cell">{stock.trendLabel}</td>
      <td className="px-4 py-3 text-sm font-medium text-slate-100">
        {formatMoney(stock.price, stock.currency)}
      </td>
      <td className={`px-4 py-3 text-sm font-medium ${isUp ? 'text-emerald-400' : 'text-red-400'}`}>
        {isUp ? '+' : ''}
        {stock.changePercent.toFixed(2)}%
      </td>
      <td className="hidden px-4 py-3 text-sm text-slate-400 sm:table-cell">
        {formatVolume(stock.volume)}
      </td>
      <td className="hidden px-4 py-3 text-sm tabular-nums text-slate-500 md:table-cell">
        {stock.confidence}%
      </td>
    </tr>
  );
}
