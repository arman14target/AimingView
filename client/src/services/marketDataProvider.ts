import axios from 'axios';
import type { Candle, ChartInterval, SearchResult, SelectedStock, StockQuote } from '../types';
import type {
  WeeklyOpportunityAnalysis,
  WeeklyRankedStockRow,
  WeeklyTop300Result,
} from '../types/weeklyOpportunity';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api/stock',
  timeout: 15000,
});

function stockParams(stock: Pick<SelectedStock, 'isin' | 'eurSymbol' | 'name'>) {
  return {
    ...(stock.isin ? { isin: stock.isin } : {}),
    ...(stock.eurSymbol ? { eurSymbol: stock.eurSymbol } : {}),
    ...(stock.name ? { name: stock.name } : {}),
  };
}

/** Client-side abstraction over market data — swap backend providers without UI changes. */
export interface MarketDataProvider {
  search(query: string): Promise<SearchResult[]>;
  getQuote(stock: SelectedStock): Promise<StockQuote>;
  getCandles(stock: SelectedStock, interval: ChartInterval): Promise<Candle[]>;
  getTop300(refresh?: boolean): Promise<import('../types').TopStockRow[]>;
  getScore(stock: SelectedStock): Promise<import('../types').StockScoreResult>;
  getTradingViewGettexUrl(stock: SelectedStock): Promise<{ ticker: string; url: string }>;
  getWeeklyOpportunity(stock: SelectedStock): Promise<WeeklyOpportunityAnalysis>;
  getTop300Weekly(refresh?: boolean): Promise<WeeklyTop300Result>;
}

export const marketDataProvider: MarketDataProvider = {
  async search(query: string) {
    const { data } = await api.get<SearchResult[]>('/search', { params: { q: query } });
    return data;
  },

  async getQuote(stock: SelectedStock) {
    const { data } = await api.get<StockQuote>(`/quote/${encodeURIComponent(stock.symbol)}`, {
      params: stockParams(stock),
    });
    return data;
  },

  async getCandles(stock: SelectedStock, interval: ChartInterval) {
    const { data } = await api.get<Candle[]>(`/candles/${encodeURIComponent(stock.symbol)}`, {
      params: { interval, ...stockParams(stock) },
    });
    return data;
  },

  async getTop300(refresh = false) {
    const { data } = await api.get<import('../types').TopStockRow[]>('/top300', {
      params: refresh ? { refresh: 'true' } : undefined,
    });
    return data;
  },

  async getTradingViewGettexUrl(stock: SelectedStock) {
    const { data } = await api.get<{ ticker: string; url: string }>(
      `/tradingview/${encodeURIComponent(stock.symbol)}`,
      { params: stockParams(stock) }
    );
    return data;
  },

  async getScore(stock: SelectedStock) {
    const { data } = await api.get<import('../types').StockScoreResult>(
      `/score/${encodeURIComponent(stock.symbol)}`,
      { params: stockParams(stock) }
    );
    return data;
  },

  async getWeeklyOpportunity(stock: SelectedStock) {
    const { data } = await api.get<WeeklyOpportunityAnalysis>(
      `/weekly-opportunity/${encodeURIComponent(stock.symbol)}`,
      { params: stockParams(stock) }
    );
    return data;
  },

  async getTop300Weekly(refresh = false) {
    const response = await api.get<WeeklyRankedStockRow[] | {
      status: 'computing';
      progress: import('../types/weeklyOpportunity').WeeklyRankingProgress;
      rows: WeeklyRankedStockRow[];
    }>('/top300-weekly', {
      params: refresh ? { refresh: 'true' } : undefined,
      timeout: 10000,
      validateStatus: (status) => status === 200 || status === 202,
    });

    if (response.status === 200 && Array.isArray(response.data)) {
      return { rows: response.data, computing: false };
    }

    const body = response.data;
    if (body && typeof body === 'object' && 'status' in body && body.status === 'computing') {
      return {
        rows: body.rows ?? [],
        computing: true,
        progress: body.progress,
      };
    }

    throw new Error('Unexpected weekly ranking response');
  },
};
