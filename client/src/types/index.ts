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
export type TradeDirection = 'long' | 'short';

export interface KeyLevels {
  support: number[];
  resistance: number[];
  nearestSupport: number | null;
  nearestResistance: number | null;
  breakoutZones: { price: number; direction: 'up' | 'down' }[];
}

export interface TradingChecklist {
  trendAligned: boolean;
  atKeyLevel: boolean;
  volumeConfirmation: boolean;
  clearStopLoss: boolean;
  riskRewardValid: boolean;
  allValid: boolean;
}

export type TradeSignalDirection = 'LONG' | 'SHORT' | 'NONE';

export interface TradeSetup {
  direction: TradeDirection;
  tradeSignal: TradeSignalDirection;
  trend: Trend;
  volumeLevel: VolumeLevel;
  levels: KeyLevels;
  entryValid: boolean;
  entryPrice: number;
  stopLoss: number | null;
  takeProfit1: number | null;
  takeProfit2: number | null;
  riskRewardRatio: number | null;
  checklist: TradingChecklist;
  score: number;
}

export interface SelectedStock {
  symbol: string;
  name: string;
  isin?: string;
  eurSymbol?: string;
}

export type ScoreLabel = 'high' | 'neutral' | 'avoid';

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

export interface StockScoreResult {
  total: number;
  trend: Trend;
  trendStrength: number;
  levelProximity: number;
  volumeStrength: number;
  volatility: number;
  riskReward: number;
  riskRewardRatio: number | null;
  symbol: string;
  name: string;
  price: number;
  changePercent: number;
  volume: number;
  currency: string;
  scoringInterval: ChartInterval;
}
