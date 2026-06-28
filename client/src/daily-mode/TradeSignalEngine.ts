import type { Candle, Trend, VolumeLevel, TradingChecklist } from '../types';
import { detectTrend } from '../utils/trendDetection';
import { calculateLevels } from '../utils/calculateLevels';
import { analyzeVolume, getVolumeRatio } from '../utils/volumeAnalysis';
import { clamp, scoreTrendStrength, scoreVolumeStrength, scoreRiskReward } from '../utils/calculateScore';

const LEVEL_TOLERANCE = 0.008;

export type TradeSignalDirection = 'LONG' | 'SHORT' | 'NONE';
export type ConfidenceLevel = 'HIGH' | 'MEDIUM' | 'LOW';
export type SetupType = 'breakout' | 'rejection' | 'none';

export interface StockDataInput {
  symbol: string;
  name: string;
  price: number;
  changePercent: number;
  volume: number;
  candles: Candle[];
  currency: string;
}

export interface TradeSignalResult {
  signal: TradeSignalDirection;
  confidence: ConfidenceLevel;
  entryZone: { low: number; high: number } | null;
  stopLoss: number | null;
  tp1: number | null;
  tp2: number | null;
  score: number;
  validTrade: boolean;
  riskRewardRatio: number | null;
  checklist: TradingChecklist;
  trend: Trend;
  volumeLevel: VolumeLevel;
  setupType: SetupType;
}

const SIGNAL_WEIGHTS = {
  trend: 0.3,
  volume: 0.25,
  structure: 0.25,
  riskReward: 0.2,
} as const;

function isNearLevel(price: number, level: number | null): boolean {
  if (level == null) return false;
  return Math.abs(price - level) / level <= LEVEL_TOLERANCE;
}

function detectSetupType(
  trend: Trend,
  price: number,
  levels: ReturnType<typeof calculateLevels>
): SetupType {
  const nearSupport = isNearLevel(price, levels.nearestSupport);
  const nearResistance = isNearLevel(price, levels.nearestResistance);

  if (trend === 'bullish' && nearSupport) return 'rejection';
  if (trend === 'bullish' && nearResistance) return 'breakout';
  if (trend === 'bearish' && nearResistance) return 'rejection';
  if (trend === 'bearish' && nearSupport) return 'breakout';
  return 'none';
}

function resolveSignal(trend: Trend, setupType: SetupType): TradeSignalDirection {
  if (setupType === 'none' || trend === 'sideways') return 'NONE';
  if (trend === 'bullish' && (setupType === 'rejection' || setupType === 'breakout')) return 'LONG';
  if (trend === 'bearish' && (setupType === 'rejection' || setupType === 'breakout')) return 'SHORT';
  return 'NONE';
}

function computeEntryZone(
  signal: TradeSignalDirection,
  price: number,
  setupType: SetupType,
  levels: ReturnType<typeof calculateLevels>
): { low: number; high: number } | null {
  if (signal === 'NONE') return null;

  if (signal === 'LONG') {
    if (setupType === 'rejection' && levels.nearestSupport) {
      return { low: levels.nearestSupport * 0.998, high: price * 1.003 };
    }
    if (setupType === 'breakout') {
      const base = levels.nearestResistance ?? price;
      return { low: price * 0.997, high: base * 1.005 };
    }
    return { low: price * 0.995, high: price * 1.005 };
  }

  if (setupType === 'rejection' && levels.nearestResistance) {
    return { low: price * 0.997, high: levels.nearestResistance * 1.002 };
  }
  if (setupType === 'breakout') {
    const base = levels.nearestSupport ?? price;
    return { low: base * 0.995, high: price * 1.003 };
  }
  return { low: price * 0.995, high: price * 1.005 };
}

function computeStopLoss(
  signal: TradeSignalDirection,
  price: number,
  levels: ReturnType<typeof calculateLevels>
): number | null {
  const buffer = 0.003;

  if (signal === 'LONG') {
    const base = levels.nearestSupport ?? levels.support[levels.support.length - 1] ?? null;
    return base != null ? base * (1 - buffer) : price * 0.97;
  }
  if (signal === 'SHORT') {
    const base = levels.nearestResistance ?? levels.resistance[0] ?? null;
    return base != null ? base * (1 + buffer) : price * 1.03;
  }
  return null;
}

function computeTakeProfits(
  signal: TradeSignalDirection,
  price: number,
  stopLoss: number,
  levels: ReturnType<typeof calculateLevels>
): { tp1: number | null; tp2: number | null } {
  const risk = Math.abs(price - stopLoss);
  if (risk === 0) return { tp1: null, tp2: null };

  let tp1: number | null = null;

  if (signal === 'LONG') {
    tp1 = levels.nearestResistance ?? price + risk;
  } else {
    tp1 = levels.nearestSupport ?? price - risk;
  }

  const reward1 = tp1 != null ? Math.abs(tp1 - price) : risk;
  const tp2 = signal === 'LONG' ? price + reward1 * 2 : price - reward1 * 2;
  const minTp2 = signal === 'LONG' ? price + risk * 2 : price - risk * 2;
  const finalTp2 = signal === 'LONG' ? Math.max(tp2, minTp2) : Math.min(tp2, minTp2);

  return { tp1, tp2: finalTp2 };
}

function scoreStructure(setupType: SetupType, atKeyLevel: boolean, trend: Trend): number {
  if (setupType === 'none') return 25;
  let score = atKeyLevel ? 92 : 55;
  if (trend !== 'sideways') score += 5;
  if (setupType === 'rejection') score += 3;
  return clamp(score);
}

function resolveConfidence(score: number, validTrade: boolean): ConfidenceLevel {
  if (!validTrade) return 'LOW';
  if (score >= 80) return 'HIGH';
  if (score >= 60) return 'MEDIUM';
  return 'LOW';
}

/** Daily trading signal engine — breakout/rejection setups with weighted scoring. */
export function generateTradeSignal(stockData: StockDataInput): TradeSignalResult {
  const { price, candles } = stockData;

  if (candles.length < 10 || price <= 0) {
    const emptyChecklist: TradingChecklist = {
      trendAligned: false,
      atKeyLevel: false,
      volumeConfirmation: false,
      clearStopLoss: false,
      riskRewardValid: false,
      allValid: false,
    };
    return {
      signal: 'NONE',
      confidence: 'LOW',
      entryZone: null,
      stopLoss: null,
      tp1: null,
      tp2: null,
      score: 0,
      validTrade: false,
      riskRewardRatio: null,
      checklist: emptyChecklist,
      trend: 'sideways',
      volumeLevel: 'low',
      setupType: 'none',
    };
  }

  const trend = detectTrend(candles);
  const volumeLevel = analyzeVolume(candles);
  const volumeRatio = getVolumeRatio(candles);
  const levels = calculateLevels(candles, price);
  const setupType = detectSetupType(trend, price, levels);
  const signal = resolveSignal(trend, setupType);

  const stopLoss = signal !== 'NONE' ? computeStopLoss(signal, price, levels) : null;
  const { tp1, tp2 } =
    stopLoss != null && signal !== 'NONE'
      ? computeTakeProfits(signal, price, stopLoss, levels)
      : { tp1: null, tp2: null };

  const risk = stopLoss != null ? Math.abs(price - stopLoss) : 0;
  const reward = tp1 != null ? Math.abs(tp1 - price) : 0;
  const riskRewardRatio = risk > 0 ? reward / risk : null;

  const atKeyLevel =
    isNearLevel(price, levels.nearestSupport) || isNearLevel(price, levels.nearestResistance);

  const trendAligned =
    (signal === 'LONG' && trend === 'bullish') ||
    (signal === 'SHORT' && trend === 'bearish');

  const volumeConfirmation = volumeLevel === 'high' || volumeLevel === 'normal';
  const clearStopLoss = stopLoss != null && risk > 0;
  const riskRewardValid = riskRewardRatio != null && riskRewardRatio >= 2;

  const checklist: TradingChecklist = {
    trendAligned,
    atKeyLevel,
    volumeConfirmation,
    clearStopLoss,
    riskRewardValid,
    allValid: trendAligned && atKeyLevel && volumeConfirmation && clearStopLoss && riskRewardValid,
  };

  const trendScore = scoreTrendStrength(trend);
  const volumeScore = scoreVolumeStrength(volumeLevel, volumeRatio);
  const structureScore = scoreStructure(setupType, atKeyLevel, trend);
  const rrScore = scoreRiskReward(riskRewardRatio);

  const score = clamp(
    Math.round(
      trendScore * SIGNAL_WEIGHTS.trend +
        volumeScore * SIGNAL_WEIGHTS.volume +
        structureScore * SIGNAL_WEIGHTS.structure +
        rrScore * SIGNAL_WEIGHTS.riskReward
    )
  );

  const validTrade = checklist.allValid && signal !== 'NONE' && score >= 50;
  const entryZone = computeEntryZone(signal, price, setupType, levels);
  const confidence = resolveConfidence(score, validTrade);

  return {
    signal,
    confidence,
    entryZone,
    stopLoss,
    tp1,
    tp2,
    score,
    validTrade,
    riskRewardRatio,
    checklist,
    trend,
    volumeLevel,
    setupType,
  };
}
