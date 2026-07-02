import { useQuery } from '@tanstack/react-query';
import { marketDataProvider } from '../services/marketDataProvider';
import type { SelectedStock } from '../types';

export function useWeeklyOpportunity(stock: SelectedStock | null) {
  return useQuery({
    queryKey: ['weekly-opportunity', stock?.symbol, stock?.isin, stock?.eurSymbol, stock?.name],
    queryFn: () => marketDataProvider.getWeeklyOpportunity(stock!),
    enabled: !!stock,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });
}
