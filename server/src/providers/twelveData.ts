import axios from 'axios';
import type { Candle, ChartInterval, SearchResult, StockQuote } from '../types.js';

const BASE = 'https://api.twelvedata.com';

function getApiKey(): string | undefined {
  return process.env.TWELVE_DATA_API_KEY;
}

export async function searchTwelveData(query: string): Promise<SearchResult[]> {
  const key = getApiKey();
  if (!key) return [];

  try {
    const { data } = await axios.get(`${BASE}/symbol_search`, {
      params: { symbol: query, apikey: key },
      timeout: 8000,
    });

    return (data?.data ?? []).slice(0, 10).map((r: { symbol: string; instrument_name: string; exchange: string }) => ({
      symbol: r.symbol,
      name: r.instrument_name,
      exchange: r.exchange,
    }));
  } catch {
    return [];
  }
}

export async function getTwelveDataQuote(symbol: string): Promise<StockQuote | null> {
  const key = getApiKey();
  if (!key) return null;

  try {
    const { data } = await axios.get(`${BASE}/quote`, {
      params: { symbol, apikey: key },
      timeout: 8000,
    });

    if (!data || data.status === 'error' || !data.close) return null;

    const price = Number(data.close);
    const prev = Number(data.previous_close ?? price);
    const change = price - prev;
    const changePercent = Number(data.percent_change ?? (prev ? (change / prev) * 100 : 0));

    return {
      symbol: data.symbol ?? symbol,
      name: data.name ?? symbol,
      price,
      change,
      changePercent,
      high: Number(data.high ?? price),
      low: Number(data.low ?? price),
      open: Number(data.open ?? price),
      previousClose: prev,
      volume: Number(data.volume ?? 0),
      currency: 'USD',
      source: 'twelve_data',
    };
  } catch {
    return null;
  }
}

export async function getTwelveDataCandles(symbol: string, interval: ChartInterval): Promise<Candle[]> {
  const key = getApiKey();
  if (!key) return [];

  const intervalMap: Record<ChartInterval, string> = {
    '1D': '15min',
    '1W': '1h',
    '1M': '1day',
  };

  const outputsizeMap: Record<ChartInterval, number> = {
    '1D': 50,
    '1W': 120,
    '1M': 30,
  };

  try {
    const { data } = await axios.get(`${BASE}/time_series`, {
      params: {
        symbol,
        interval: intervalMap[interval],
        outputsize: outputsizeMap[interval],
        apikey: key,
      },
      timeout: 12000,
    });

    const values = data?.values ?? [];
    return values
      .map((v: { datetime: string; open: string; high: string; low: string; close: string; volume: string }) => ({
        time: new Date(v.datetime).getTime() / 1000,
        open: Number(v.open),
        high: Number(v.high),
        low: Number(v.low),
        close: Number(v.close),
        volume: Number(v.volume),
      }))
      .reverse();
  } catch {
    return [];
  }
}
