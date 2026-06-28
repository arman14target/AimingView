import axios from 'axios';
import type { Candle, ChartInterval, SearchResult, StockQuote } from '../types.js';

const BASE = 'https://www.alphavantage.co/query';

function getApiKey(): string {
  return process.env.ALPHA_VANTAGE_API_KEY || 'demo';
}

export async function searchAlphaVantage(query: string): Promise<SearchResult[]> {
  try {
    const { data } = await axios.get(BASE, {
      params: {
        function: 'SYMBOL_SEARCH',
        keywords: query,
        apikey: getApiKey(),
      },
      timeout: 10000,
    });

    const matches = data?.bestMatches ?? [];
    return matches.slice(0, 10).map((m: Record<string, string>) => ({
      symbol: m['1. symbol'],
      name: m['2. name'],
      type: m['3. type'],
      exchange: m['4. region'],
    }));
  } catch {
    return [];
  }
}

export async function getAlphaVantageQuote(symbol: string): Promise<StockQuote | null> {
  try {
    const { data } = await axios.get(BASE, {
      params: {
        function: 'GLOBAL_QUOTE',
        symbol,
        apikey: getApiKey(),
      },
      timeout: 10000,
    });

    const q = data?.['Global Quote'];
    if (!q || !q['05. price']) return null;

    const price = Number(q['05. price']);
    const change = Number(q['09. change']);
    const changePercent = parseFloat(String(q['10. change percent']).replace('%', ''));

    return {
      symbol: q['01. symbol'],
      name: symbol,
      price,
      change,
      changePercent,
      high: Number(q['03. high']),
      low: Number(q['04. low']),
      open: Number(q['02. open']),
      previousClose: Number(q['08. previous close']),
      volume: Number(q['06. volume']),
      currency: 'USD',
      source: 'alpha_vantage',
    };
  } catch {
    return null;
  }
}

export async function getAlphaVantageCandles(
  symbol: string,
  interval: ChartInterval
): Promise<Candle[]> {
  try {
    const params: Record<string, string> = {
      symbol,
      apikey: getApiKey(),
    };

    if (interval === '1D') {
      params.function = 'TIME_SERIES_INTRADAY';
      params.interval = '15min';
      params.outputsize = 'compact';
    } else {
      params.function = 'TIME_SERIES_DAILY';
      params.outputsize = interval === '1M' ? 'full' : 'compact';
    }

    const { data } = await axios.get(BASE, { params, timeout: 15000 });

    const seriesKey = Object.keys(data).find((k) => k.includes('Time Series'));
    if (!seriesKey) return [];

    const series = data[seriesKey] as Record<string, Record<string, string>>;
    const candles: Candle[] = Object.entries(series).map(([time, bar]) => ({
      time: new Date(time).getTime() / 1000,
      open: Number(bar['1. open']),
      high: Number(bar['2. high']),
      low: Number(bar['3. low']),
      close: Number(bar['4. close']),
      volume: Number(bar['5. volume'] ?? bar['6. volume'] ?? 0),
    }));

    candles.sort((a, b) => a.time - b.time);
    return filterByInterval(candles, interval);
  } catch {
    return [];
  }
}

function filterByInterval(candles: Candle[], interval: ChartInterval): Candle[] {
  const now = Date.now() / 1000;
  const limits: Record<ChartInterval, number> = {
    '1D': 86400,
    '1W': 86400 * 7,
    '1M': 86400 * 30,
  };
  const cutoff = now - limits[interval];
  return candles.filter((c) => c.time >= cutoff);
}
