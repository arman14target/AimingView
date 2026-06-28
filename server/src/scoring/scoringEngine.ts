import type { Candle, Trend, VolumeLevel } from '../types.js';
import { calculateLevels } from './calculateLevels.js';
import { detectTrend } from './trendDetection.js';
import { analyzeVolume, getVolumeRatio } from './volumeAnalysis.js';

export interface ScoreBreakdown {
  trendStrength: number;
  levelProximity: number;
  volumeStrength: number;
  volatility: number;
  riskReward: number;
  total: number;
}

export interface ScoringResult extends ScoreBreakdown {
  trend: Trend;
  riskRewardRatio: number | null;
}

const WEIGHTS = {
  trendStrength: 0.3,
  levelProximity: 0.25,
  volumeStrength: 0.2,
  volatility: 0.1,
  riskReward: 0.15,
};

function clamp(value: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, value));
}

function scoreTrendStrength(trend: Trend): number {
  if (trend === 'bullish' || trend === 'bearish') return 88;
  return 48;
}

function scoreLevelProximity(
  price: number,
  levels: ReturnType<typeof calculateLevels>
): number {
  const candidates = [levels.nearestSupport, levels.nearestResistance].filter(
    (l): l is number => l != null
  );
  if (candidates.length === 0) return 35;

  const nearestPct = Math.min(...candidates.map((l) => Math.abs(price - l) / price));
  if (nearestPct <= 0.008) return 100;
  if (nearestPct <= 0.02) return 82;
  if (nearestPct <= 0.035) return 65;
  if (nearestPct <= 0.05) return 45;
  return clamp(100 - nearestPct * 800);
}

function scoreVolumeStrength(level: VolumeLevel, ratio: number): number {
  const base = level === 'high' ? 90 : level === 'normal' ? 62 : 28;
  return clamp(base + (ratio - 1) * 12);
}

function scoreVolatility(candles: Candle[], price: number): number {
  if (candles.length < 15 || price <= 0) return 50;

  const recent = candles.slice(-14);
  const ranges = recent.map((c) => (c.high - c.low) / price);
  const avgRange = ranges.reduce((s, r) => s + r, 0) / ranges.length;

  // Sweet spot ~1–2.5% daily range
  if (avgRange >= 0.01 && avgRange <= 0.025) return 92;
  if (avgRange >= 0.005 && avgRange < 0.01) return 70;
  if (avgRange > 0.025 && avgRange <= 0.04) return 68;
  if (avgRange < 0.005) return 42;
  return 50;
}

function computeRiskReward(
  price: number,
  levels: ReturnType<typeof calculateLevels>,
  trend: Trend
): number | null {
  const direction = trend === 'bearish' ? 'short' : 'long';
  let stop: number | null = null;
  let target: number | null = null;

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

function scoreRiskReward(ratio: number | null): number {
  if (ratio == null) return 25;
  if (ratio >= 3) return 100;
  if (ratio >= 2) return 85;
  if (ratio >= 1.5) return 65;
  if (ratio >= 1) return 45;
  return clamp(ratio * 40);
}

/** Deterministic 0–100 trade opportunity score. */
export function calculateTradingScore(candles: Candle[], currentPrice: number): ScoringResult {
  const trend = detectTrend(candles);
  const levels = calculateLevels(candles, currentPrice);
  const volumeLevel = analyzeVolume(candles);
  const volumeRatio = getVolumeRatio(candles);
  const riskRewardRatio = computeRiskReward(currentPrice, levels, trend);

  const trendStrength = scoreTrendStrength(trend);
  const levelProximity = scoreLevelProximity(currentPrice, levels);
  const volumeStrength = scoreVolumeStrength(volumeLevel, volumeRatio);
  const volatility = scoreVolatility(candles, currentPrice);
  const riskReward = scoreRiskReward(riskRewardRatio);

  const total = clamp(
    Math.round(
      trendStrength * WEIGHTS.trendStrength +
        levelProximity * WEIGHTS.levelProximity +
        volumeStrength * WEIGHTS.volumeStrength +
        volatility * WEIGHTS.volatility +
        riskReward * WEIGHTS.riskReward
    )
  );

  return {
    trend,
    trendStrength,
    levelProximity,
    volumeStrength,
    volatility,
    riskReward,
    riskRewardRatio,
    total,
  };
}

export function getScoreLabel(score: number): 'high' | 'neutral' | 'avoid' {
  if (score >= 80) return 'high';
  if (score >= 50) return 'neutral';
  return 'avoid';
}
