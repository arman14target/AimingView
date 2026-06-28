import axios from 'axios';
import type { Candle, ChartInterval, SearchResult, SelectedStock, StockQuote } from '../types';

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
  getTop200(refresh?: boolean): Promise<import('../types').TopStockRow[]>;
  getScore(stock: SelectedStock): Promise<import('../types').StockScoreResult>;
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

  async getTop200(refresh = false) {
    const { data } = await api.get<import('../types').TopStockRow[]>('/top200', {
      params: refresh ? { refresh: 'true' } : undefined,
    });
    return data;
  },

  async getScore(stock: SelectedStock) {
    const { data } = await api.get<import('../types').StockScoreResult>(
      `/score/${encodeURIComponent(stock.symbol)}`,
      { params: stockParams(stock) }
    );
    return data;
  },
};
