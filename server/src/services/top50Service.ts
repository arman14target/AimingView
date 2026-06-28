import NodeCache from 'node-cache';
import { TOP_300_STOCKS } from '../data/top300.js';
import { resolveIsin } from '../data/stockIsins.js';
import { marketDataService } from '../services/marketDataService.js';
import { calculateTradingScore, type ScoringResult } from '../scoring/scoringEngine.js';
import * as frankfurt from '../providers/frankfurt.js';
import type { Trend } from '../types.js';

/** All ranking scores use 1M daily candles — independent of chart timeframe. */
export const SCORING_INTERVAL = '1M' as const;

export interface TopStockRow {
  rank: number;
  symbol: string;
  name: string;
  price: number;
  changePercent: number;
  volume: number;
  score: number;
  trend: Trend;
  currency: string;
  isin?: string;
  eurSymbol?: string;
  source?: string;
}

export interface StockScoreResponse extends ScoringResult {
  symbol: string;
  name: string;
  price: number;
  changePercent: number;
  volume: number;
  currency: string;
  source: string;
  isin?: string;
  eurSymbol?: string;
  scoringInterval: typeof SCORING_INTERVAL;
}

const cache = new NodeCache({ stdTTL: 600, checkperiod: 120 });
const CACHE_KEY = 'top300-ranked';

async function processBatch<T, R>(
  items: T[],
  fn: (item: T) => Promise<R | null>,
  concurrency = 5
): Promise<R[]> {
  const results: R[] = [];
  for (let i = 0; i < items.length; i += concurrency) {
    const chunk = items.slice(i, i + concurrency);
    const batch = await Promise.all(chunk.map(fn));
    results.push(...batch.filter((r): r is R => r != null));
  }
  return results;
}

interface StockIdentity {
  symbol: string;
  name: string;
}

interface StockMeta {
  isin?: string;
  eurSymbol?: string;
  name?: string;
}

export async function scoreSingleStock(
  stock: StockIdentity,
  meta: StockMeta = {}
): Promise<StockScoreResponse | null> {
  try {
    const displayName = meta.name ?? stock.name;
    const isin = meta.isin ?? resolveIsin(stock.symbol);
    const eurSymbol =
      meta.eurSymbol ??
      (await frankfurt.resolveFrankfurtSymbol(stock.symbol, displayName)) ??
      undefined;

    const [quote, candles] = await Promise.all([
      marketDataService.getQuote(stock.symbol, isin, eurSymbol, displayName),
      marketDataService.getCandles(stock.symbol, SCORING_INTERVAL, isin, eurSymbol, displayName),
    ]);

    if (!quote || candles.length < 10) return null;

    const scoring = calculateTradingScore(candles, quote.price);

    return {
      ...scoring,
      symbol: stock.symbol,
      name: quote.name || stock.name,
      price: quote.price,
      changePercent: quote.changePercent,
      volume: quote.volume,
      currency: quote.currency,
      source: quote.source,
      isin,
      eurSymbol,
      scoringInterval: SCORING_INTERVAL,
    };
  } catch {
    return null;
  }
}

async function scoreStockForRanking(stock: StockIdentity): Promise<TopStockRow | null> {
  const result = await scoreSingleStock(stock);
  if (!result) return null;

  return {
    rank: 0,
    symbol: result.symbol,
    name: result.name,
    price: result.price,
    changePercent: result.changePercent,
    volume: result.volume,
    score: result.total,
    trend: result.trend,
    currency: result.currency,
    isin: result.isin,
    eurSymbol: result.eurSymbol,
    source: result.source,
  };
}

export async function getTop300Ranked(force = false): Promise<TopStockRow[]> {
  if (!force) {
    const cached = cache.get<TopStockRow[]>(CACHE_KEY);
    if (cached) return cached;
  }

  const rows = await processBatch(TOP_300_STOCKS, scoreStockForRanking, 4);
  const ranked = rows
    .filter((row) => row.trend !== 'bearish')
    .sort((a, b) => b.score - a.score)
    .map((row, index) => ({ ...row, rank: index + 1 }));

  cache.set(CACHE_KEY, ranked);
  return ranked;
}

/** @deprecated Use getTop300Ranked */
export const getTop200Ranked = getTop300Ranked;
