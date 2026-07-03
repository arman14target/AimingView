import NodeCache from 'node-cache';
import { TOP_300_STOCKS } from '../data/top300.js';
import {
  loadWeeklyMarketContext,
  scoreWeeklyOpportunityFast,
  type WeeklyScoreSnapshot,
} from './tradingAnalysis/weeklyOpportunityService.js';

export interface WeeklyRankedStockRow extends WeeklyScoreSnapshot {
  rank: number;
}

export interface WeeklyRankingProgress {
  done: number;
  total: number;
  startedAt: string;
}

export type WeeklyRankingApiResponse =
  | WeeklyRankedStockRow[]
  | {
      status: 'computing';
      progress: WeeklyRankingProgress;
      rows: WeeklyRankedStockRow[];
    };

const cache = new NodeCache({ stdTTL: 900, checkperiod: 120 });
const CACHE_KEY = 'top300-weekly-ranked';
const BATCH_CONCURRENCY = 10;

let computeInFlight: Promise<void> | null = null;
let progress: WeeklyRankingProgress | null = null;

function rankRows(rows: WeeklyScoreSnapshot[]): WeeklyRankedStockRow[] {
  return rows
    .sort((a, b) => b.weeklyScore - a.weeklyScore)
    .map((row, index) => ({ ...row, rank: index + 1 }));
}

function setPartialCache(rows: WeeklyScoreSnapshot[]) {
  cache.set(CACHE_KEY, rankRows(rows), 900);
}

async function computeWeeklyRankings(force: boolean): Promise<void> {
  if (force) {
    cache.del(CACHE_KEY);
  }

  const startedAt = new Date().toISOString();
  progress = { done: 0, total: TOP_300_STOCKS.length, startedAt };

  const market = await loadWeeklyMarketContext();
  const results: WeeklyScoreSnapshot[] = [];

  for (let i = 0; i < TOP_300_STOCKS.length; i += BATCH_CONCURRENCY) {
    const chunk = TOP_300_STOCKS.slice(i, i + BATCH_CONCURRENCY);
    const batch = await Promise.all(
      chunk.map((stock) => scoreWeeklyOpportunityFast(stock.symbol, stock.name, market))
    );

    for (const row of batch) {
      if (row) results.push(row);
    }

    progress = {
      done: Math.min(i + chunk.length, TOP_300_STOCKS.length),
      total: TOP_300_STOCKS.length,
      startedAt,
    };

    setPartialCache(results);
  }

  cache.set(CACHE_KEY, rankRows(results), 900);
  progress = null;
}

function startWeeklyRankingCompute(force = false): void {
  if (computeInFlight && !force) return;

  if (force) {
    computeInFlight = null;
    progress = null;
  }

  if (computeInFlight) return;

  computeInFlight = computeWeeklyRankings(force)
    .catch((err) => {
      console.error('Weekly ranking compute failed:', err);
    })
    .finally(() => {
      computeInFlight = null;
    });
}

export function warmWeeklyRankingCache(): void {
  const cached = cache.get<WeeklyRankedStockRow[]>(CACHE_KEY);
  if (cached && cached.length > 0) return;
  if (computeInFlight) return;
  console.log('Warming weekly Top 300 ranking cache in background…');
  startWeeklyRankingCompute(false);
}

export function getTop300WeeklyRanking(force = false): WeeklyRankingApiResponse {
  if (force) {
    startWeeklyRankingCompute(true);
    const rows = cache.get<WeeklyRankedStockRow[]>(CACHE_KEY) ?? [];
    return {
      status: 'computing',
      progress: progress ?? {
        done: rows.length,
        total: TOP_300_STOCKS.length,
        startedAt: new Date().toISOString(),
      },
      rows,
    };
  }

  if (!progress && !computeInFlight) {
    const cached = cache.get<WeeklyRankedStockRow[]>(CACHE_KEY);
    if (cached && cached.length > 0) {
      return cached;
    }
    startWeeklyRankingCompute(false);
  }

  const rows = cache.get<WeeklyRankedStockRow[]>(CACHE_KEY) ?? [];
  return {
    status: 'computing',
    progress: progress ?? {
      done: rows.length,
      total: TOP_300_STOCKS.length,
      startedAt: new Date().toISOString(),
    },
    rows,
  };
}
