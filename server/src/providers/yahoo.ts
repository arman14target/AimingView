import axios from 'axios';
import type { Candle, ChartInterval, SearchResult, StockQuote } from '../types.js';

/** Yahoo Finance unofficial API via backend proxy (no API key required). */
export async function searchYahoo(query: string): Promise<SearchResult[]> {
  try {
    const { data } = await axios.get('https://query1.finance.yahoo.com/v1/finance/search', {
      params: { q: query, quotesCount: 10, newsCount: 0 },
      headers: { 'User-Agent': 'Mozilla/5.0' },
      timeout: 8000,
    });

    return (data?.quotes ?? [])
      .filter((q: { quoteType?: string }) => ['EQUITY', 'ETF'].includes(q.quoteType ?? ''))
      .slice(0, 10)
      .map((q: { symbol: string; shortname?: string; longname?: string; exchange?: string }) => ({
        symbol: q.symbol,
        name: q.shortname ?? q.longname ?? q.symbol,
        exchange: q.exchange,
      }));
  } catch {
    return [];
  }
}

export async function getYahooQuote(symbol: string): Promise<StockQuote | null> {
  try {
    const { data } = await axios.get(
      `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}`,
      {
        params: { interval: '1d', range: '1d' },
        headers: { 'User-Agent': 'Mozilla/5.0' },
        timeout: 8000,
      }
    );

    const result = data?.chart?.result?.[0];
    const meta = result?.meta;
    if (!meta?.regularMarketPrice) return null;

    const price = meta.regularMarketPrice;
    const prev = meta.chartPreviousClose ?? meta.previousClose ?? price;
    const change = price - prev;
    const changePercent = prev ? (change / prev) * 100 : 0;

    return {
      symbol: meta.symbol,
      name: meta.shortName ?? meta.longName ?? symbol,
      price,
      change,
      changePercent,
      high: meta.regularMarketDayHigh ?? price,
      low: meta.regularMarketDayLow ?? price,
      open: meta.regularMarketOpen ?? price,
      previousClose: prev,
      volume: meta.regularMarketVolume ?? 0,
      currency: meta.currency ?? 'USD',
      source: 'yahoo',
    };
  } catch {
    return null;
  }
}

export async function getYahooCandles(symbol: string, interval: ChartInterval): Promise<Candle[]> {
  const rangeMap: Record<ChartInterval, { range: string; interval: string }> = {
    '1D': { range: '1d', interval: '5m' },
    '1W': { range: '5d', interval: '15m' },
    '1M': { range: '1mo', interval: '1d' },
  };

  const { range, interval: yInterval } = rangeMap[interval];
  return fetchYahooChart(symbol, range, yInterval);
}

/** Long daily history for MA200 / weekly swing analysis (up to ~2 years). */
export async function getYahooDailyHistory(symbol: string, range = '2y'): Promise<Candle[]> {
  return fetchYahooChart(symbol, range, '1d');
}

async function fetchYahooChart(symbol: string, range: string, interval: string): Promise<Candle[]> {
  try {
    const { data } = await axios.get(
      `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}`,
      {
        params: { range, interval },
        headers: { 'User-Agent': 'Mozilla/5.0' },
        timeout: 12000,
      }
    );

    const result = data?.chart?.result?.[0];
    const timestamps: number[] = result?.timestamp ?? [];
    const quote = result?.indicators?.quote?.[0];
    if (!quote || timestamps.length === 0) return [];

    return timestamps
      .map((time, i) => ({
        time,
        open: quote.open[i],
        high: quote.high[i],
        low: quote.low[i],
        close: quote.close[i],
        volume: quote.volume[i] ?? 0,
      }))
      .filter((c) => c.open != null && c.close != null) as Candle[];
  } catch {
    return [];
  }
}
