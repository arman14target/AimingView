import NodeCache from 'node-cache';
import { TOP_300_STOCKS } from '../data/top300.js';
import {
  loadWeeklyMarketContext,
  scoreWeeklyOpportunityLight,
  type WeeklyScoreSnapshot,
} from './tradingAnalysis/weeklyOpportunityService.js';

export interface WeeklyRankedStockRow extends WeeklyScoreSnapshot {
  rank: number;
}

const cache = new NodeCache({ stdTTL: 900, checkperiod: 120 });
const CACHE_KEY = 'top300-weekly-ranked';

async function processBatch<T, R>(
  items: T[],
  fn: (item: T) => Promise<R | null>,
  concurrency = 4
): Promise<R[]> {
  const results: R[] = [];
  for (let i = 0; i < items.length; i += concurrency) {
    const chunk = items.slice(i, i + concurrency);
    const batch = await Promise.all(chunk.map(fn));
    for (const row of batch) {
      if (row != null) results.push(row);
    }
  }
  return results;
}

export async function getTop300WeeklyRanked(force = false): Promise<WeeklyRankedStockRow[]> {
  if (!force) {
    const cached = cache.get<WeeklyRankedStockRow[]>(CACHE_KEY);
    if (cached) return cached;
  }

  const market = await loadWeeklyMarketContext();

  const rows = await processBatch(
    TOP_300_STOCKS,
    async (stock) => {
      const snapshot = await scoreWeeklyOpportunityLight(
        stock.symbol,
        stock.name,
        undefined,
        undefined,
        market
      );
      return snapshot;
    },
    4
  );

  const ranked = rows
    .sort((a, b) => b.weeklyScore - a.weeklyScore)
    .map((row, index) => ({ ...row, rank: index + 1 }));

  cache.set(CACHE_KEY, ranked);
  return ranked;
}
