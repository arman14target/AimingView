import type { Candle, TradeDirection, TradeSetup } from '../types';
import { calculateLevels } from '../utils/calculateLevels';
import { analyzeVolume } from '../utils/volumeAnalysis';
import { detectTrend } from '../utils/trendDetection';

const LEVEL_TOLERANCE = 0.008; // 0.8% proximity to key level

function isNearLevel(price: number, level: number | null): boolean {
  if (level == null) return false;
  return Math.abs(price - level) / level <= LEVEL_TOLERANCE;
}

function determineDirection(trend: ReturnType<typeof detectTrend>, price: number, levels: ReturnType<typeof calculateLevels>): TradeDirection {
  if (trend === 'bullish') return 'long';
  if (trend === 'bearish') return 'short';
  // Sideways: bias from position in range
  if (levels.nearestSupport && levels.nearestResistance) {
    const range = levels.nearestResistance - levels.nearestSupport;
    const position = (price - levels.nearestSupport) / range;
    return position < 0.4 ? 'long' : position > 0.6 ? 'short' : 'long';
  }
  return 'long';
}

function computeStopLoss(direction: TradeDirection, price: number, levels: ReturnType<typeof calculateLevels>): number | null {
  const buffer = 0.003; // 0.3% beyond structure

  if (direction === 'long') {
    const base = levels.nearestSupport ?? levels.support[levels.support.length - 1] ?? null;
    return base != null ? base * (1 - buffer) : price * 0.97;
  }

  const base = levels.nearestResistance ?? levels.resistance[0] ?? null;
  return base != null ? base * (1 + buffer) : price * 1.03;
}

function computeTakeProfits(
  direction: TradeDirection,
  price: number,
  stopLoss: number,
  levels: ReturnType<typeof calculateLevels>
): { tp1: number | null; tp2: number | null } {
  const risk = Math.abs(price - stopLoss);
  if (risk === 0) return { tp1: null, tp2: null };

  let tp1: number | null = null;

  if (direction === 'long') {
    tp1 = levels.nearestResistance;
    if (!tp1) tp1 = price + risk;
  } else {
    tp1 = levels.nearestSupport;
    if (!tp1) tp1 = price - risk;
  }

  const reward1 = tp1 != null ? Math.abs(tp1 - price) : risk;
  const tp2 = direction === 'long' ? price + reward1 * 2 : price - reward1 * 2;

  // TP2 minimum 2R
  const minTp2 = direction === 'long' ? price + risk * 2 : price - risk * 2;
  const finalTp2 = direction === 'long' ? Math.max(tp2, minTp2) : Math.min(tp2, minTp2);

  return { tp1, tp2: finalTp2 };
}

type SetupType = 'rejection' | 'breakout' | 'none';

function detectSetupType(
  trend: ReturnType<typeof detectTrend>,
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

/** Entry at key level — rejection (bounce) or breakout, not raw market price. */
function computeEntryPrice(
  direction: TradeDirection,
  currentPrice: number,
  levels: ReturnType<typeof calculateLevels>,
  setupType: SetupType
): number {
  if (direction === 'long') {
    if (setupType === 'rejection' && levels.nearestSupport != null) {
      return levels.nearestSupport;
    }
    if (setupType === 'breakout' && levels.nearestResistance != null) {
      return levels.nearestResistance;
    }
    if (levels.nearestSupport != null) return levels.nearestSupport;
    return currentPrice;
  }

  if (setupType === 'rejection' && levels.nearestResistance != null) {
    return levels.nearestResistance;
  }
  if (setupType === 'breakout' && levels.nearestSupport != null) {
    return levels.nearestSupport;
  }
  if (levels.nearestResistance != null) return levels.nearestResistance;
  return currentPrice;
}

/** Trading checklist engine — naked chart structure + volume + risk management. */
export function analyzeTradeSetup(candles: Candle[], currentPrice: number): TradeSetup {
  const trend = detectTrend(candles);
  const volumeLevel = analyzeVolume(candles);
  const levels = calculateLevels(candles, currentPrice);
  const direction = determineDirection(trend, currentPrice, levels);
  const setupType = detectSetupType(trend, currentPrice, levels);
  const entryPrice = computeEntryPrice(direction, currentPrice, levels, setupType);

  const stopLoss = computeStopLoss(direction, entryPrice, levels);
  const { tp1, tp2 } = stopLoss != null
    ? computeTakeProfits(direction, entryPrice, stopLoss, levels)
    : { tp1: null, tp2: null };

  const risk = stopLoss != null ? Math.abs(entryPrice - stopLoss) : 0;
  const reward = tp1 != null ? Math.abs(tp1 - entryPrice) : 0;
  const riskRewardRatio = risk > 0 ? reward / risk : null;

  const trendAligned =
    (direction === 'long' && trend === 'bullish') ||
    (direction === 'short' && trend === 'bearish') ||
    (trend === 'sideways' && (isNearLevel(currentPrice, levels.nearestSupport) || isNearLevel(currentPrice, levels.nearestResistance)));

  const atKeyLevel =
    isNearLevel(currentPrice, levels.nearestSupport) ||
    isNearLevel(currentPrice, levels.nearestResistance);

  const volumeConfirmation = volumeLevel === 'high' || (volumeLevel === 'normal' && trend !== 'sideways');
  const clearStopLoss = stopLoss != null && risk > 0;
  const riskRewardValid = riskRewardRatio != null && riskRewardRatio >= 2;

  const checklist = {
    trendAligned,
    atKeyLevel,
    volumeConfirmation,
    clearStopLoss,
    riskRewardValid,
    allValid: trendAligned && atKeyLevel && volumeConfirmation && clearStopLoss && riskRewardValid,
  };

  return {
    direction,
    trend,
    volumeLevel,
    levels,
    entryValid: checklist.allValid,
    entryPrice,
    stopLoss,
    takeProfit1: tp1,
    takeProfit2: tp2,
    riskRewardRatio,
    checklist,
  };
}
