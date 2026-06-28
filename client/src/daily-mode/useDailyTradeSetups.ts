import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { marketDataProvider } from '../services/marketDataProvider';
import { useTopStocks } from '../hooks/useTopStocks';
import { generateTradeSignal } from './TradeSignalEngine';
import { getUsMarketSession } from './usMarketSession';
import type { MarketRiskLevel } from './MarketOverview';
import type { TopStockRow } from '../types';
import type { TradeSignalResult } from './TradeSignalEngine';

export interface DailyTradeSetup {
  stock: TopStockRow;
  signal: TradeSignalResult;
}

const CANDIDATE_COUNT = 300;
const MAX_DISPLAY = 10;
const MIN_QUALITY_SCORE = 80;
const BATCH_SIZE = 4;

async function fetchSetupsForStocks(stocks: TopStockRow[]): Promise<DailyTradeSetup[]> {
  const results: DailyTradeSetup[] = [];

  for (let i = 0; i < stocks.length; i += BATCH_SIZE) {
    const batch = stocks.slice(i, i + BATCH_SIZE);
    const batchResults = await Promise.all(
      batch.map(async (stock) => {
        try {
          const candles = await marketDataProvider.getCandles(
            {
              symbol: stock.symbol,
              name: stock.name,
              isin: stock.isin,
              eurSymbol: stock.eurSymbol,
            },
            '1M'
          );
          const signal = generateTradeSignal({
            symbol: stock.symbol,
            name: stock.name,
            price: stock.price,
            changePercent: stock.changePercent,
            volume: stock.volume,
            candles,
            currency: stock.currency,
          });
          return { stock, signal };
        } catch {
          return null;
        }
      })
    );
    results.push(...batchResults.filter((r): r is DailyTradeSetup => r != null));
  }

  return results
    .filter((s) => s.signal.signal === 'LONG' && s.signal.validTrade && s.signal.score >= MIN_QUALITY_SCORE)
    .sort((a, b) => b.signal.score - a.signal.score)
    .slice(0, MAX_DISPLAY);
}

function computeMarketRisk(stocks: TopStockRow[]): MarketRiskLevel {
  if (stocks.length === 0) return 'medium';
  const avgAbsChange =
    stocks.slice(0, 20).reduce((sum, s) => sum + Math.abs(s.changePercent), 0) /
    Math.min(stocks.length, 20);

  if (avgAbsChange < 1.2) return 'low';
  if (avgAbsChange < 2.5) return 'medium';
  return 'high';
}

export function useDailyTradeSetups() {
  const topStocks = useTopStocks();

  const candidates = useMemo(
    () => (topStocks.data ?? []).slice(0, CANDIDATE_COUNT),
    [topStocks.data]
  );

  const setupsQuery = useQuery({
    queryKey: ['daily-setups', candidates.map((s) => s.symbol).join(',')],
    queryFn: () => fetchSetupsForStocks(candidates),
    enabled: candidates.length > 0,
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

  const marketSession = getUsMarketSession();
  const riskLevel = computeMarketRisk(topStocks.data ?? []);
  const validSetups = setupsQuery.data?.length ?? 0;

  return {
    setups: setupsQuery.data ?? [],
    isLoading: topStocks.isLoading || setupsQuery.isLoading,
    isAnalyzing: setupsQuery.isLoading || setupsQuery.isFetching,
    isError: topStocks.isError || setupsQuery.isError,
    refetch: async () => {
      await topStocks.refetch();
      await setupsQuery.refetch();
    },
    marketSession,
    riskLevel,
    validSetups,
  };
}
