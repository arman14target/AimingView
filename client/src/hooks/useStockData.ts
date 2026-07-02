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

const ANALYSIS_INTERVAL: ChartInterval = '1M';

export function useTradeAnalysis(stock: SelectedStock | null, chartInterval: ChartInterval) {
  const candlesQuery = useStockCandles(stock, chartInterval);
  const analysisCandlesQuery = useStockCandles(stock, ANALYSIS_INTERVAL);
  const quoteQuery = useStockQuote(stock);

  const price =
    quoteQuery.data?.price ??
    analysisCandlesQuery.data?.[analysisCandlesQuery.data.length - 1]?.close ??
    candlesQuery.data?.[candlesQuery.data.length - 1]?.close ??
    0;

  const analysisCandles = analysisCandlesQuery.data ?? [];

  const analysis =
    analysisCandles.length > 0 && price > 0
      ? analyzeTradeSetup(analysisCandles, price)
      : null;

  return {
    quote: quoteQuery,
    candles: candlesQuery,
    analysis,
    analysisInterval: ANALYSIS_INTERVAL,
    price,
  };
}
