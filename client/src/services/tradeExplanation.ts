import type { ChartInterval, StockScoreResult, TradeSetup } from '../types';
import { getScoreLabel, getScoreQualityText, SCORE_WEIGHTS } from '../utils/calculateScore';
import { getTrendLabel } from '../utils/trendDetection';
import { formatRiskReward } from '../utils/riskReward';
import { formatPlain } from '../utils/formatMoney';

export interface TradeExplanation {
  verdict: 'valid' | 'invalid';
  headline: string;
  summary: string;
  strengths: string[];
  weaknesses: string[];
  scoreInsights: string[];
}

const CHECKLIST_KEYS = [
  'trendAligned',
  'atKeyLevel',
  'volumeConfirmation',
  'clearStopLoss',
  'riskRewardValid',
] as const;

function explainChecklistItem(
  key: (typeof CHECKLIST_KEYS)[number],
  setup: TradeSetup,
  price: number
): { pass: string; fail: string } {
  const { trend, tradeSignal, volumeLevel, levels, riskRewardRatio, stopLoss } = setup;
  const proposedDirection =
    tradeSignal === 'LONG' ? 'long' : tradeSignal === 'SHORT' ? 'short' : 'no trade';

  switch (key) {
    case 'trendAligned':
      return {
        pass: `Trend is ${getTrendLabel(trend).toLowerCase()} and aligns with the proposed ${proposedDirection.toUpperCase()} direction — structure supports the trade bias.`,
        fail:
          trend === 'sideways'
            ? `Trend is sideways/range-bound with no clear directional edge for a ${proposedDirection.toUpperCase()} setup.`
            : tradeSignal === 'SHORT'
              ? 'Setup is bearish (short-only structure). Long-only mode — skip this trade.'
              : `Proposed ${proposedDirection.toUpperCase()} direction conflicts with the ${getTrendLabel(trend).toLowerCase()} structure.`,
      };
    case 'atKeyLevel': {
      const nearSupport = levels.nearestSupport != null;
      const nearResistance = levels.nearestResistance != null;
      const level =
        nearSupport && nearResistance
          ? `support (${formatPlain(levels.nearestSupport!)}) or resistance (${formatPlain(levels.nearestResistance!)})`
          : nearSupport
            ? `support at ${formatPlain(levels.nearestSupport!)}`
            : nearResistance
              ? `resistance at ${formatPlain(levels.nearestResistance!)}`
              : 'a key level';
      return {
        pass: `Price at ${formatPlain(price)} is within 0.8% of ${level} — entry sits at a decision point.`,
        fail: `Price at ${formatPlain(price)} is not near support or resistance (needs within 0.8%). Wait for price to reach a key level.`,
      };
    }
    case 'volumeConfirmation':
      return {
        pass:
          volumeLevel === 'high'
            ? 'Volume is elevated above the 20-period average — participation confirms the move.'
            : 'Volume is at normal levels and supports the current structure.',
        fail:
          volumeLevel === 'low'
            ? 'Volume is below average — weak participation reduces conviction. Wait for volume confirmation.'
            : 'Volume does not confirm the setup in the current range conditions.',
      };
    case 'clearStopLoss':
      return {
        pass:
          stopLoss != null
            ? `Stop loss is defined at ${formatPlain(stopLoss)} — invalidation level is structurally clear.`
            : 'Structural invalidation level is marked valid by checklist rules.',
        fail: 'No clear structural stop loss could be defined. Without invalidation, risk is undefined.',
      };
    case 'riskRewardValid':
      return {
        pass: `Risk/reward is ${formatRiskReward(riskRewardRatio)} — reward justifies the risk (minimum 2:1 required).`,
        fail:
          riskRewardRatio != null
            ? `Risk/reward is only ${formatRiskReward(riskRewardRatio)} — below the 2:1 minimum. Targets are too close relative to stop distance.`
            : 'Risk/reward cannot be calculated — stop loss or take profit levels are missing.',
      };
  }
}

function scoreFactorInsight(
  label: string,
  value: number,
  weight: number,
  commentary: string
): string {
  const quality = value >= 80 ? 'strong' : value >= 50 ? 'moderate' : 'weak';
  return `${label} (${value}/100, ${Math.round(weight * 100)}% weight) — ${quality}. ${commentary}`;
}

/** Deterministic trade explanation from structure, checklist, and AI score. */
export function generateTradeExplanation(
  setup: TradeSetup,
  score: StockScoreResult,
  price: number,
  chartInterval: ChartInterval
): TradeExplanation {
  const strengths: string[] = [];
  const weaknesses: string[] = [];

  for (const key of CHECKLIST_KEYS) {
    const { pass, fail } = explainChecklistItem(key, setup, price);
    const passed = setup.checklist[key];
    // Avoid promoting pass text when required level data is missing (e.g. stop loss).
    if (passed && key === 'clearStopLoss' && setup.stopLoss == null) {
      weaknesses.push(fail);
      continue;
    }
    if (passed) strengths.push(pass);
    else weaknesses.push(fail);
  }

  const scoreLabel = getScoreLabel(score.total);
  const scoreInsights: string[] = [
    scoreFactorInsight(
      'Trend strength',
      score.trendStrength,
      SCORE_WEIGHTS.trendStrength,
      `Market structure reads ${getTrendLabel(score.trend).toLowerCase()}.`
    ),
    scoreFactorInsight(
      'Key level proximity',
      score.levelProximity,
      SCORE_WEIGHTS.levelProximity,
      'Measures how close price is to nearest support or resistance.'
    ),
    scoreFactorInsight(
      'Volume strength',
      score.volumeStrength,
      SCORE_WEIGHTS.volumeStrength,
      'Higher volume relative to recent average improves setup quality.'
    ),
    scoreFactorInsight(
      'Volatility',
      score.volatility,
      SCORE_WEIGHTS.volatility,
      'Ideal range is moderate — enough movement for targets without excessive chop.'
    ),
    scoreFactorInsight(
      'Risk/reward',
      score.riskReward,
      SCORE_WEIGHTS.riskReward,
      score.riskRewardRatio != null
        ? `Structural R:R is ${formatRiskReward(score.riskRewardRatio)}.`
        : 'R:R could not be scored from current levels.'
    ),
  ];

  const verdict = setup.entryValid ? 'valid' : 'invalid';
  const qualityText = getScoreQualityText(score.total);

  if (verdict === 'valid') {
    return {
      verdict,
      headline: 'Why this trade is valid',
      summary: `All 5 checklist rules pass on the ${chartInterval} chart (same engine as Daily Mode). AI score ${score.total}/100 (${qualityText}). ${scoreLabel === 'high' ? 'This is an A-grade structural setup.' : scoreLabel === 'neutral' ? 'Structure is acceptable but not top-tier — verify before sizing up.' : 'Checklist passes but overall score is low — proceed with extra caution.'}`,
      strengths,
      weaknesses: scoreLabel === 'avoid' ? [`AI score is ${score.total}/100 (avoid zone) despite passing checklist — mixed signals.`] : [],
      scoreInsights,
    };
  }

  const failedCount = CHECKLIST_KEYS.filter((k) => !setup.checklist[k]).length;

  return {
    verdict,
    headline: 'Why this trade is not valid',
    summary: `${failedCount} of 5 checklist rule${failedCount === 1 ? '' : 's'} failed on the ${chartInterval} chart (same engine as Daily Mode). AI score ${score.total}/100 (${qualityText}). ${setup.tradeSignal === 'SHORT' ? 'Bearish structure — long-only mode, skip.' : scoreLabel === 'avoid' ? 'Avoid forcing entries — wait for structure to improve.' : 'No trade until all criteria align.'}`,
    strengths,
    weaknesses,
    scoreInsights,
  };
}
