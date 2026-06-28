import { useQuery } from '@tanstack/react-query';
import { marketDataProvider } from '../services/marketDataProvider';
import { analyzeTradeSetup } from '../services/technicalAnalysis';
import type { ChartInterval, SelectedStock } from '../types';

export function useStockQuote(stock: SelectedStock | null) {
  return useQuery({
    queryKey: ['quote', stock?.symbol, stock?.isin, stock?.eurSymbol],
    queryFn: () => marketDataProvider.getQuote(stock!),
    enabled: !!stock,
    refetchInterval: 30_000,
    staleTime: 15_000,
  });
}

export function useStockCandles(stock: SelectedStock | null, interval: ChartInterval) {
  return useQuery({
    queryKey: ['candles', stock?.symbol, stock?.isin, stock?.eurSymbol, interval],
    queryFn: () => marketDataProvider.getCandles(stock!, interval),
    enabled: !!stock,
    staleTime: 60_000,
  });
}

export function useTradeAnalysis(stock: SelectedStock | null, interval: ChartInterval) {
  const candlesQuery = useStockCandles(stock, interval);
  const quoteQuery = useStockQuote(stock);

  const price = quoteQuery.data?.price ?? candlesQuery.data?.[candlesQuery.data.length - 1]?.close ?? 0;
  const candles = candlesQuery.data ?? [];

  const analysis = candles.length > 0 && price > 0 ? analyzeTradeSetup(candles, price) : null;

  return {
    quote: quoteQuery,
    candles: candlesQuery,
    analysis,
    price,
  };
}
