import { useQuery } from '@tanstack/react-query';
import { marketDataProvider } from '../services/marketDataProvider';
import { buildTradingViewGettexChartUrl } from '../utils/tradingView';
import type { SelectedStock, StockQuote } from '../types';

function isDirectGettexQuote(quote?: StockQuote | null): boolean {
  return quote?.source === 'gettex';
}

export function useTradingViewGettexUrl(
  stock: SelectedStock | null,
  quote?: StockQuote | null
) {
  const quoteTicker = isDirectGettexQuote(quote) ? quote!.symbol : undefined;
  const quoteUrl = quoteTicker ? buildTradingViewGettexChartUrl(quoteTicker) : undefined;

  // ISIN lookup returns the GETTEX ticker; Frankfurt/Yahoo quote symbols are not valid on TradingView.
  const preferIsinLookup = Boolean(stock?.isin) && !isDirectGettexQuote(quote);

  const fallbackQuery = useQuery({
    queryKey: ['tradingview-gettex', stock?.symbol, stock?.isin, stock?.eurSymbol, stock?.name],
    queryFn: () => marketDataProvider.getTradingViewGettexUrl(stock!),
    enabled: !!stock && (preferIsinLookup || !quoteUrl),
    staleTime: 24 * 60 * 60 * 1000,
    retry: 1,
  });

  const url = preferIsinLookup
    ? fallbackQuery.data?.url ?? null
    : quoteUrl ?? fallbackQuery.data?.url ?? null;

  const ticker = preferIsinLookup
    ? fallbackQuery.data?.ticker ?? null
    : quoteTicker ?? fallbackQuery.data?.ticker ?? null;

  return {
    url,
    ticker,
    isLoading: (preferIsinLookup || !quoteUrl) && fallbackQuery.isLoading,
  };
}
