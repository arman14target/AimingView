import { useNavigate } from 'react-router-dom';
import type { TopStockRow } from '../types';
import { TradingScoreBadge } from './TradingScoreBadge';
import { formatMoney } from '../utils/formatMoney';

interface StockRowProps {
  stock: TopStockRow;
}

function formatVolume(vol: number) {
  if (vol >= 1_000_000) return `${(vol / 1_000_000).toFixed(1)}M`;
  if (vol >= 1_000) return `${(vol / 1_000).toFixed(1)}K`;
  return vol.toString();
}

function trendColor(trend: TopStockRow['trend']) {
  if (trend === 'bullish') return 'text-emerald-400';
  if (trend === 'bearish') return 'text-red-400';
  return 'text-slate-400';
}

export function StockRow({ stock }: StockRowProps) {
  const navigate = useNavigate();
  const isUp = stock.changePercent >= 0;

  return (
    <tr
      onClick={() =>
        navigate(`/stock/${encodeURIComponent(stock.symbol)}`, {
          state: {
            name: stock.name,
            listScore: stock.score,
            isin: stock.isin,
            eurSymbol: stock.eurSymbol,
            from: 'top300',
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
      <td className="px-4 py-3">
        <TradingScoreBadge score={stock.score} compact />
      </td>
      <td className={`hidden px-4 py-3 text-sm capitalize lg:table-cell ${trendColor(stock.trend)}`}>
        {stock.trend}
      </td>
    </tr>
  );
}
