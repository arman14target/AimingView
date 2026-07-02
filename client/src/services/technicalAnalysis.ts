import type { Candle, TradeSetup } from '../types';
import { calculateLevels } from '../utils/calculateLevels';
import { generateTradeSignal } from '../daily-mode/TradeSignalEngine';

function entryFromZone(zone: { low: number; high: number } | null, fallback: number): number {
  if (zone == null) return fallback;
  return (zone.low + zone.high) / 2;
}

/** Trading checklist — same engine as Daily Mode (long setups only). */
export function analyzeTradeSetup(candles: Candle[], currentPrice: number): TradeSetup {
  const lastCandle = candles[candles.length - 1];
  const signal = generateTradeSignal({
    symbol: '',
    name: '',
    price: currentPrice,
    changePercent: 0,
    volume: lastCandle?.volume ?? 0,
    candles,
    currency: 'EUR',
  });

  const levels = calculateLevels(candles, currentPrice);
  const longOnlyValid = signal.validTrade && signal.signal === 'LONG';

  return {
    direction: 'long',
    tradeSignal: signal.signal,
    trend: signal.trend,
    volumeLevel: signal.volumeLevel,
    levels,
    entryValid: longOnlyValid,
    entryPrice: entryFromZone(signal.entryZone, currentPrice),
    stopLoss: signal.stopLoss,
    takeProfit1: signal.tp1,
    takeProfit2: signal.tp2,
    riskRewardRatio: signal.riskRewardRatio,
    checklist: signal.checklist,
    score: signal.score,
  };
}
