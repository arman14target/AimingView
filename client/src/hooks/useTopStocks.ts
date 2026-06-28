import { useQuery } from '@tanstack/react-query';
import { marketDataProvider } from '../services/marketDataProvider';

export function useTopStocks() {
  return useQuery({
    queryKey: ['top300'],
    queryFn: () => marketDataProvider.getTop300(),
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });
}
