import axios from 'axios';
import type { Candle, ChartInterval, SearchResult, StockQuote } from '../types.js';

const BASE = 'https://finnhub.io/api/v1';

function getApiKey(): string | undefined {
  return process.env.FINNHUB_API_KEY;
}

export async function searchFinnhub(query: string): Promise<SearchResult[]> {
  const key = getApiKey();
  if (!key) return [];

  try {
    const { data } = await axios.get(`${BASE}/search`, {
      params: { q: query, token: key },
      timeout: 8000,
    });

    return (data?.result ?? []).slice(0, 10).map((r: { symbol: string; description: string; type: string }) => ({
      symbol: r.symbol,
      name: r.description,
      type: r.type,
    }));
  } catch {
    return [];
  }
}

export async function getFinnhubQuote(symbol: string): Promise<StockQuote | null> {
  const key = getApiKey();
  if (!key) return null;

  try {
    const [quoteRes, profileRes] = await Promise.all([
      axios.get(`${BASE}/quote`, { params: { symbol, token: key }, timeout: 8000 }),
      axios.get(`${BASE}/stock/profile2`, { params: { symbol, token: key }, timeout: 8000 }).catch(() => null),
    ]);

    const q = quoteRes.data;
    if (!q || q.c == null) return null;

    const profile = profileRes?.data;
    const change = q.c - q.pc;
    const changePercent = q.pc ? (change / q.pc) * 100 : 0;

    return {
      symbol,
      name: profile?.name ?? symbol,
      price: q.c,
      change,
      changePercent,
      high: q.h ?? q.c,
      low: q.l ?? q.c,
      open: q.o ?? q.c,
      previousClose: q.pc,
      volume: 0,
      currency: profile?.currency ?? 'USD',
      source: 'finnhub',
    };
  } catch {
    return null;
  }
}

export async function getFinnhubCandles(symbol: string, interval: ChartInterval): Promise<Candle[]> {
  const key = getApiKey();
  if (!key) return [];

  const resolutionMap: Record<ChartInterval, string> = {
    '1D': '15',
    '1W': '60',
    '1M': 'D',
  };

  const daysMap: Record<ChartInterval, number> = {
    '1D': 1,
    '1W': 7,
    '1M': 30,
  };

  const to = Math.floor(Date.now() / 1000);
  const from = to - daysMap[interval] * 86400;

  try {
    const { data } = await axios.get(`${BASE}/stock/candle`, {
      params: {
        symbol,
        resolution: resolutionMap[interval],
        from,
        to,
        token: key,
      },
      timeout: 10000,
    });

    if (data.s !== 'ok') return [];

    return data.t.map((time: number, i: number) => ({
      time,
      open: data.o[i],
      high: data.h[i],
      low: data.l[i],
      close: data.c[i],
      volume: data.v[i],
    }));
  } catch {
    return [];
  }
}
