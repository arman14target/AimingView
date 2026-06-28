import type { Candle, Trend, VolumeLevel } from '../types';
import type { KeyLevels } from '../types';

export interface ScoreBreakdown {
  trendStrength: number;
  levelProximity: number;
  volumeStrength: number;
  volatility: number;
  riskReward: number;
}

export interface ScoringResult extends ScoreBreakdown {
  total: number;
  trend: Trend;
  riskRewardRatio: number | null;
}

export const SCORE_WEIGHTS = {
  trendStrength: 0.3,
  levelProximity: 0.25,
  volumeStrength: 0.2,
  volatility: 0.1,
  riskReward: 0.15,
} as const;

export function clamp(value: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, value));
}

export function scoreTrendStrength(trend: Trend): number {
  if (trend === 'bullish' || trend === 'bearish') return 88;
  return 48;
}

export function scoreLevelProximity(price: number, levels: KeyLevels): number {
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

export function scoreVolumeStrength(level: VolumeLevel, ratio: number): number {
  const base = level === 'high' ? 90 : level === 'normal' ? 62 : 28;
  return clamp(base + (ratio - 1) * 12);
}

export function scoreVolatility(candles: Candle[], price: number): number {
  if (candles.length < 15 || price <= 0) return 50;

  const recent = candles.slice(-14);
  const avgRange =
    recent.reduce((s, c) => s + (c.high - c.low) / price, 0) / recent.length;

  if (avgRange >= 0.01 && avgRange <= 0.025) return 92;
  if (avgRange >= 0.005 && avgRange < 0.01) return 70;
  if (avgRange > 0.025 && avgRange <= 0.04) return 68;
  if (avgRange < 0.005) return 42;
  return 50;
}

export function scoreRiskReward(ratio: number | null): number {
  if (ratio == null) return 25;
  if (ratio >= 3) return 100;
  if (ratio >= 2) return 85;
  if (ratio >= 1.5) return 65;
  if (ratio >= 1) return 45;
  return clamp(ratio * 40);
}

export function combineWeightedScore(breakdown: ScoreBreakdown): number {
  return clamp(
    Math.round(
      breakdown.trendStrength * SCORE_WEIGHTS.trendStrength +
        breakdown.levelProximity * SCORE_WEIGHTS.levelProximity +
        breakdown.volumeStrength * SCORE_WEIGHTS.volumeStrength +
        breakdown.volatility * SCORE_WEIGHTS.volatility +
        breakdown.riskReward * SCORE_WEIGHTS.riskReward
    )
  );
}

export function getScoreLabel(score: number): 'high' | 'neutral' | 'avoid' {
  if (score >= 80) return 'high';
  if (score >= 50) return 'neutral';
  return 'avoid';
}

export function getScoreQualityText(score: number): string {
  const label = getScoreLabel(score);
  if (label === 'high') return 'High quality setup';
  if (label === 'neutral') return 'Neutral';
  return 'Avoid';
}
