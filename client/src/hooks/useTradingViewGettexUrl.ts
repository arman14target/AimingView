import { useQuery } from '@tanstack/react-query';
import { marketDataProvider } from '../services/marketDataProvider';
import { buildTradingViewGettexChartUrl } from '../utils/tradingView';
import type { SelectedStock, StockQuote } from '../types';

export function useTradingViewGettexUrl(
  stock: SelectedStock | null,
  quote?: StockQuote | null
) {
  const quoteTicker = quote?.source === 'gettex' ? quote.symbol : undefined;
  const quoteUrl = quoteTicker ? buildTradingViewGettexChartUrl(quoteTicker) : undefined;

  const fallbackQuery = useQuery({
    queryKey: ['tradingview-gettex', stock?.symbol, stock?.isin, stock?.eurSymbol, stock?.name],
    queryFn: () => marketDataProvider.getTradingViewGettexUrl(stock!),
    enabled: !!stock && !quoteUrl,
    staleTime: 24 * 60 * 60 * 1000,
    retry: 1,
  });

  return {
    url: quoteUrl ?? fallbackQuery.data?.url ?? null,
    ticker: quoteTicker ?? fallbackQuery.data?.ticker ?? null,
    isLoading: !quoteUrl && fallbackQuery.isLoading,
  };
}
