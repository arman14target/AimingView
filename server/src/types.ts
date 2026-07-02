export interface SearchResult {
  symbol: string;
  name: string;
  type?: string;
  exchange?: string;
  isin?: string;
  eurSymbol?: string;
}

export interface StockQuote {
  symbol: string;
  name: string;
  price: number;
  change: number;
  changePercent: number;
  high: number;
  low: number;
  open: number;
  previousClose: number;
  volume: number;
  currency: string;
  source: string;
}

export interface Candle {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export type ChartInterval = '1D' | '1W' | '1M';
export type Trend = 'bullish' | 'bearish' | 'sideways';
export type VolumeLevel = 'high' | 'normal' | 'low';

export interface MarketDataProvider {
  name: string;
  search(query: string): Promise<SearchResult[]>;
  getQuote(symbol: string, isin?: string, eurSymbol?: string, name?: string): Promise<StockQuote | null>;
  getCandles(
    symbol: string,
    interval: ChartInterval,
    isin?: string,
    eurSymbol?: string,
    name?: string
  ): Promise<Candle[]>;
}
