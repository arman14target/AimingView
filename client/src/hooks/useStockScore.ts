import { useQuery } from '@tanstack/react-query';
import { marketDataProvider } from '../services/marketDataProvider';
import type { SelectedStock } from '../types';

/** Same server-side score as Top 200 list (1M candles, unified engine). */
export function useStockScore(stock: SelectedStock | null, listScore?: number) {
  return useQuery({
    queryKey: ['score', stock?.symbol, stock?.isin, stock?.eurSymbol, stock?.name],
    queryFn: () => marketDataProvider.getScore(stock!),
    enabled: !!stock,
    staleTime: 5 * 60 * 1000,
    placeholderData:
      listScore != null && stock
        ? {
            total: listScore,
            symbol: stock.symbol,
            name: stock.name,
            trend: 'sideways',
            trendStrength: 0,
            levelProximity: 0,
            volumeStrength: 0,
            volatility: 0,
            riskReward: 0,
            riskRewardRatio: null,
            price: 0,
            changePercent: 0,
            volume: 0,
            currency: 'USD',
            scoringInterval: '1M',
          }
        : undefined,
  });
}
