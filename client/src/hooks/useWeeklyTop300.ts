import { useQuery } from '@tanstack/react-query';
import { marketDataProvider } from '../services/marketDataProvider';

export function useWeeklyTop300() {
  return useQuery({
    queryKey: ['top300-weekly'],
    queryFn: () => marketDataProvider.getTop300Weekly(),
    staleTime: 10 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchInterval: (query) => (query.state.data?.computing ? 1500 : false),
  });
}
