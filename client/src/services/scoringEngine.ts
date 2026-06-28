import type { Candle, Trend, KeyLevels } from '../types';
import { detectTrend } from '../utils/trendDetection';
import { calculateLevels } from '../utils/calculateLevels';
import { analyzeVolume, getVolumeRatio } from '../utils/volumeAnalysis';
import type { ScoreBreakdown, ScoringResult } from '../utils/calculateScore';
import {
  scoreTrendStrength,
  scoreLevelProximity,
  scoreVolumeStrength,
  scoreVolatility,
  scoreRiskReward,
  combineWeightedScore,
  getScoreLabel,
} from '../utils/calculateScore';

export { getScoreLabel };
export type { ScoreBreakdown, ScoringResult };

/** Matches server scoringEngine computeRiskReward — not the full trade checklist. */
function computeRiskRewardForScore(
  price: number,
  levels: KeyLevels,
  trend: Trend
): number | null {
  const direction = trend === 'bearish' ? 'short' : 'long';
  let stop: number;
  let target: number;

  if (direction === 'long') {
    stop = levels.nearestSupport ?? price * 0.97;
    target = levels.nearestResistance ?? price * 1.03;
  } else {
    stop = levels.nearestResistance ?? price * 1.03;
    target = levels.nearestSupport ?? price * 0.97;
  }

  const risk = Math.abs(price - stop);
  const reward = Math.abs(target - price);
  if (risk <= 0) return null;
  return reward / risk;
}

/** Deterministic 0–100 trade opportunity score (same weights as server). */
export function calculateTradingScore(candles: Candle[], currentPrice: number): ScoringResult {
  const trend = detectTrend(candles);
  const levels = calculateLevels(candles, currentPrice);
  const volumeLevel = analyzeVolume(candles);
  const volumeRatio = getVolumeRatio(candles);
  const riskRewardRatio = computeRiskRewardForScore(currentPrice, levels, trend);

  const breakdown: ScoreBreakdown = {
    trendStrength: scoreTrendStrength(trend),
    levelProximity: scoreLevelProximity(currentPrice, levels),
    volumeStrength: scoreVolumeStrength(volumeLevel, volumeRatio),
    volatility: scoreVolatility(candles, currentPrice),
    riskReward: scoreRiskReward(riskRewardRatio),
  };

  return {
    ...breakdown,
    total: combineWeightedScore(breakdown),
    trend,
    riskRewardRatio,
  };
}
