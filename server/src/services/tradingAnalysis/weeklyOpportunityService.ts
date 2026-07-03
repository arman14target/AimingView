import NodeCache from 'node-cache';
import type { Candle } from '../../types.js';
import { calculateLevels } from '../../scoring/calculateLevels.js';
import { marketDataService } from '../marketDataService.js';
import * as yahoo from '../../providers/yahoo.js';
import { resolveIsin } from '../../data/stockIsins.js';
import * as frankfurt from '../../providers/frankfurt.js';
import {
  atr,
  averageVolume,
  clampScore,
  lastSma,
  pctChangeOverDays,
  rsi,
} from '../../utils/technicalIndicators.js';
import { analyzeCatalysts, fetchFinnhubProfile, resolveSectorEtf } from './catalystAnalyzer.js';
import type {
  MasterVerdict,
  MomentumLabel,
  RelativeStrengthLabel,
  RiskRewardStatus,
  SupportResistanceTag,
  TrendLabel,
  VolatilityLabel,
  VolumeActivityLabel,
  WeeklyOpportunityAnalysis,
} from './types.js';

const cache = new NodeCache({ stdTTL: 300, checkperiod: 60 });

const BENCHMARKS = {
  spy: 'SPY',
  nasdaq: 'QQQ',
  vix: '^VIX',
} as const;

async function resolveUsSymbol(
  symbol: string,
  eurSymbol?: string,
  name?: string
): Promise<string> {
  if (!symbol.includes('.') && !symbol.includes('-')) return symbol;
  const frankfurtSymbol = await frankfurt.resolveFrankfurtSymbol(symbol, name);
  if (frankfurtSymbol && frankfurtSymbol !== symbol) {
    const base = frankfurtSymbol.replace(/\.(XF|XD|DE|F)$/i, '');
    if (base) return base;
  }
  return symbol.replace(/\.(XF|XD|DE|F)$/i, '') || symbol;
}

async function fetchDailyCandles(symbol: string): Promise<Candle[]> {
  const candles = await yahoo.getYahooDailyHistory(symbol);
  if (candles.length >= 50) return candles;

  const fallback = await marketDataService.getCandles(symbol, '1M');
  return fallback.length > candles.length ? fallback : candles;
}

function classifyMomentum(
  pct5d: number | null,
  pct10d: number | null,
  price: number,
  ma20: number | null
): { label: MomentumLabel; score: number } {
  const aboveMa20 = ma20 != null && price > ma20;

  if (pct5d != null && pct10d != null && pct5d > 5 && pct10d > 8 && aboveMa20) {
    return { label: 'Strong Bullish', score: 95 };
  }
  if (pct5d != null && pct5d > 3 && aboveMa20) {
    return { label: 'Bullish', score: 75 };
  }
  if (pct5d != null && pct5d < -5) {
    return { label: 'Bearish', score: 15 };
  }
  if (pct5d != null && pct5d < -2) {
    return { label: 'Weak', score: 35 };
  }
  return { label: 'Neutral', score: 50 };
}

function classifyTrend(
  price: number,
  ma20: number | null,
  ma50: number | null,
  ma200: number | null
): { label: TrendLabel; score: number } {
  if (ma20 == null || ma50 == null || ma200 == null) {
    if (ma20 != null && price > ma20) return { label: 'Uptrend', score: 65 };
    if (ma20 != null && price < ma20) return { label: 'Downtrend', score: 35 };
    return { label: 'Sideways', score: 50 };
  }

  const strongUp = price > ma20 && ma20 > ma50 && ma50 > ma200;
  const strongDown = price < ma20 && ma20 < ma50 && ma50 < ma200;

  if (strongUp) return { label: 'Strong Uptrend', score: 95 };
  if (price > ma20 && ma20 > ma50) return { label: 'Uptrend', score: 78 };
  if (strongDown) return { label: 'Strong Downtrend', score: 10 };
  if (price < ma20 && ma20 < ma50) return { label: 'Downtrend', score: 25 };
  return { label: 'Sideways', score: 48 };
}

function classifyVolume(relVol: number | null): { label: VolumeActivityLabel; score: number } {
  if (relVol == null) return { label: 'Normal Activity', score: 50 };
  if (relVol >= 2) return { label: 'Institutional Activity Likely', score: 92 };
  if (relVol >= 1.5) return { label: 'High Volume Breakout', score: 80 };
  if (relVol < 0.7) return { label: 'Weak Volume', score: 30 };
  return { label: 'Normal Activity', score: 58 };
}

function classifyRelativeStrength(
  vsSpy20d: number | null
): { label: RelativeStrengthLabel; score: number } {
  if (vsSpy20d == null) return { label: 'Neutral', score: 50 };
  if (vsSpy20d >= 7) return { label: 'Market Leader', score: 95 };
  if (vsSpy20d >= 3) return { label: 'Strong', score: 78 };
  if (vsSpy20d <= -3) return { label: 'Weak', score: 25 };
  return { label: 'Neutral', score: 52 };
}

function classifyVolatility(atrPct: number | null): { label: VolatilityLabel; score: number } {
  if (atrPct == null) return { label: 'Tradable volatility', score: 50 };
  if (atrPct < 2) return { label: 'Low volatility', score: 40 };
  if (atrPct <= 5) return { label: 'Tradable volatility', score: 85 };
  if (atrPct <= 6) return { label: 'High risk volatility', score: 55 };
  return { label: 'High risk volatility', score: 25 };
}

function classifyRiskReward(ratio: number | null): { status: RiskRewardStatus; score: number } {
  if (ratio == null) return { status: 'poor', score: 20 };
  if (ratio >= 3) return { status: 'excellent', score: 95 };
  if (ratio >= 2) return { status: 'good', score: 80 };
  if (ratio >= 1.5) return { status: 'marginal', score: 45 };
  return { status: 'poor', score: 20 };
}

function classifySupportTag(
  price: number,
  support: number | null,
  resistance: number | null
): SupportResistanceTag {
  if (support == null && resistance == null) return 'Range bound';

  const nearSupport = support != null && Math.abs(price - support) / support <= 0.01;
  const nearResistance =
    resistance != null && Math.abs(price - resistance) / resistance <= 0.01;

  if (nearResistance && price < (resistance ?? price)) return 'Near breakout';
  if (nearSupport) return 'Testing support';
  if (nearResistance) return 'Resistance rejection';
  if (resistance != null && price > resistance * 0.998) return 'Breakout in progress';
  return 'Range bound';
}

function scoreSupportResistance(
  distSupport: number | null,
  distResistance: number | null,
  tag: SupportResistanceTag
): number {
  if (tag === 'Near breakout' || tag === 'Breakout in progress') return 85;
  if (tag === 'Testing support') return 70;
  if (tag === 'Resistance rejection') return 35;
  if (distResistance != null && distResistance < 3) return 72;
  return 50;
}

const WEEKLY_ELITE_MIN = 80;
const WEEKLY_HIGH_MIN = 70;
const WEEKLY_WATCHLIST_MIN = 55;

function lightCatalystScore(momentum: number, trend: number, relativeStrength: number): number {
  return clampScore((momentum + trend + relativeStrength) / 3);
}

function masterVerdict(total: number): MasterVerdict {
  if (total >= WEEKLY_ELITE_MIN) return 'Elite Weekly Setup';
  if (total >= WEEKLY_HIGH_MIN) return 'High Potential';
  if (total >= WEEKLY_WATCHLIST_MIN) return 'Watchlist';
  return 'Weak Setup';
}

export interface WeeklyMarketContext {
  spyCandles: Candle[];
  nasdaqCandles: Candle[];
  vixCandles: Candle[];
  spy5d: number | null;
  spy20d: number | null;
  nasdaq20d: number | null;
  spyAboveMa20: boolean | null;
  vixLevel: number | null;
  vixCondition: 'low' | 'elevated' | 'high' | 'unknown';
  marketAlignmentScore: number;
}

export async function loadWeeklyMarketContext(): Promise<WeeklyMarketContext> {
  const [spyCandles, nasdaqCandles, vixCandles] = await Promise.all([
    yahoo.getYahooDailyHistory(BENCHMARKS.spy),
    yahoo.getYahooDailyHistory(BENCHMARKS.nasdaq),
    yahoo.getYahooDailyHistory(BENCHMARKS.vix),
  ]);

  const spyMa20 = lastSma(spyCandles, 20);
  const spyPrice = spyCandles[spyCandles.length - 1]?.close ?? null;
  const spyAboveMa20 = spyPrice != null && spyMa20 != null ? spyPrice > spyMa20 : null;
  const vixLevel = vixCandles[vixCandles.length - 1]?.close ?? null;
  const vixCondition =
    vixLevel == null ? 'unknown' : vixLevel < 18 ? 'low' : vixLevel < 28 ? 'elevated' : 'high';

  let marketAlignmentScore = 50;
  if (spyAboveMa20) marketAlignmentScore = 75;
  else if (spyAboveMa20 === false) marketAlignmentScore = 30;
  if (vixCondition === 'high') marketAlignmentScore -= 15;

  return {
    spyCandles,
    nasdaqCandles,
    vixCandles,
    spy5d: pctChangeOverDays(spyCandles, 5),
    spy20d: pctChangeOverDays(spyCandles, 20),
    nasdaq20d: pctChangeOverDays(nasdaqCandles, 20),
    spyAboveMa20,
    vixLevel,
    vixCondition,
    marketAlignmentScore: clampScore(marketAlignmentScore),
  };
}

export interface WeeklyScoreSnapshot {
  symbol: string;
  name: string;
  price: number;
  changePercent: number;
  volume: number;
  currency: string;
  isin?: string;
  eurSymbol?: string;
  weeklyScore: number;
  verdict: MasterVerdict;
  confidence: number;
  momentumLabel: MomentumLabel;
  trendLabel: TrendLabel;
  relativeStrengthLabel: RelativeStrengthLabel;
  riskRewardStatus: RiskRewardStatus;
}

export async function scoreWeeklyOpportunityLight(
  symbol: string,
  stockName: string,
  isin: string | undefined,
  eurSymbol: string | undefined,
  market: WeeklyMarketContext
): Promise<WeeklyScoreSnapshot | null> {
  try {
    const usSymbol = await resolveUsSymbol(symbol, eurSymbol, stockName);
    const resolvedIsin = isin ?? resolveIsin(symbol);

    const [quote, stockCandles] = await Promise.all([
      marketDataService.getQuote(symbol, resolvedIsin, eurSymbol, stockName),
      fetchDailyCandles(usSymbol),
    ]);

    if (!quote || stockCandles.length < 20) return null;

    const price = quote.price;
    const ma20 = lastSma(stockCandles, 20);
    const ma50 = lastSma(stockCandles, 50);
    const ma200 = lastSma(stockCandles, 200);
    const pct5d = pctChangeOverDays(stockCandles, 5);
    const pct10d = pctChangeOverDays(stockCandles, 10);
    const pct20d = pctChangeOverDays(stockCandles, 20);

    const momentumResult = classifyMomentum(pct5d, pct10d, price, ma20);
    const trendResult = classifyTrend(price, ma20, ma50, ma200);

    const currentVol = stockCandles[stockCandles.length - 1].volume;
    const avg20dVol = averageVolume(stockCandles, 20);
    const relVol = avg20dVol && avg20dVol > 0 ? currentVol / avg20dVol : null;
    const volumeResult = classifyVolume(relVol);

    const levels = calculateLevels(stockCandles, price);
    const vsSpy20d =
      pct20d != null && market.spy20d != null ? pct20d - market.spy20d : null;
    const rsResult = classifyRelativeStrength(vsSpy20d);

    const atr14 = atr(stockCandles);
    const atrPct = atr14 != null && price > 0 ? (atr14 / price) * 100 : null;
    const volResult = classifyVolatility(atrPct);

    const rr = computeRiskReward(price, levels.nearestSupport, levels.nearestResistance);
    const rrResult = classifyRiskReward(rr.ratio);

    const catalystScore = lightCatalystScore(
      momentumResult.score,
      trendResult.score,
      rsResult.score
    );

    const breakdown = {
      momentum: momentumResult.score,
      trend: trendResult.score,
      volume: volumeResult.score,
      relativeStrength: rsResult.score,
      riskReward: rrResult.score,
      catalyst: catalystScore,
      marketAlignment: market.marketAlignmentScore,
    };

    const weightedTotal =
      breakdown.momentum * 0.2 +
      breakdown.trend * 0.2 +
      breakdown.volume * 0.15 +
      breakdown.relativeStrength * 0.15 +
      breakdown.riskReward * 0.15 +
      breakdown.catalyst * 0.1 +
      breakdown.marketAlignment * 0.05;

    const weeklyScore = clampScore(weightedTotal);
    const confidence = clampScore(
      (stockCandles.length >= 200 ? 30 : stockCandles.length >= 100 ? 20 : 10) +
        (ma200 != null ? 25 : 10) +
        weeklyScore * 0.35
    );

    return {
      symbol,
      name: quote.name || stockName,
      price: quote.price,
      changePercent: quote.changePercent,
      volume: quote.volume,
      currency: quote.currency,
      isin: resolvedIsin,
      eurSymbol,
      weeklyScore,
      verdict: masterVerdict(weeklyScore),
      confidence,
      momentumLabel: momentumResult.label,
      trendLabel: trendResult.label,
      relativeStrengthLabel: rsResult.label,
      riskRewardStatus: rrResult.status,
    };
  } catch {
    return null;
  }
}

/** Fast Yahoo-only path for batch Top 300 ranking — skips gettex/Frankfurt quote chain. */
export async function scoreWeeklyOpportunityFast(
  symbol: string,
  stockName: string,
  market: WeeklyMarketContext
): Promise<WeeklyScoreSnapshot | null> {
  try {
    const [yahooQuote, stockCandles] = await Promise.all([
      yahoo.getYahooQuote(symbol),
      fetchDailyCandles(symbol),
    ]);

    if (stockCandles.length < 20) return null;

    const lastCandle = stockCandles[stockCandles.length - 1];
    const price = yahooQuote?.price ?? lastCandle.close;
    if (!price) return null;

    const ma20 = lastSma(stockCandles, 20);
    const ma50 = lastSma(stockCandles, 50);
    const ma200 = lastSma(stockCandles, 200);
    const pct5d = pctChangeOverDays(stockCandles, 5);
    const pct10d = pctChangeOverDays(stockCandles, 10);
    const pct20d = pctChangeOverDays(stockCandles, 20);

    const momentumResult = classifyMomentum(pct5d, pct10d, price, ma20);
    const trendResult = classifyTrend(price, ma20, ma50, ma200);

    const currentVol = lastCandle.volume;
    const avg20dVol = averageVolume(stockCandles, 20);
    const relVol = avg20dVol && avg20dVol > 0 ? currentVol / avg20dVol : null;
    const volumeResult = classifyVolume(relVol);

    const levels = calculateLevels(stockCandles, price);
    const vsSpy20d =
      pct20d != null && market.spy20d != null ? pct20d - market.spy20d : null;
    const rsResult = classifyRelativeStrength(vsSpy20d);

    const rr = computeRiskReward(price, levels.nearestSupport, levels.nearestResistance);
    const rrResult = classifyRiskReward(rr.ratio);

    const catalystScore = lightCatalystScore(
      momentumResult.score,
      trendResult.score,
      rsResult.score
    );

    const breakdown = {
      momentum: momentumResult.score,
      trend: trendResult.score,
      volume: volumeResult.score,
      relativeStrength: rsResult.score,
      riskReward: rrResult.score,
      catalyst: catalystScore,
      marketAlignment: market.marketAlignmentScore,
    };

    const weightedTotal =
      breakdown.momentum * 0.2 +
      breakdown.trend * 0.2 +
      breakdown.volume * 0.15 +
      breakdown.relativeStrength * 0.15 +
      breakdown.riskReward * 0.15 +
      breakdown.catalyst * 0.1 +
      breakdown.marketAlignment * 0.05;

    const weeklyScore = clampScore(weightedTotal);
    const confidence = clampScore(
      (stockCandles.length >= 200 ? 30 : stockCandles.length >= 100 ? 20 : 10) +
        (ma200 != null ? 25 : 10) +
        weeklyScore * 0.35
    );

    return {
      symbol,
      name: yahooQuote?.name ?? stockName,
      price,
      changePercent: yahooQuote?.changePercent ?? pct5d ?? 0,
      volume: yahooQuote?.volume ?? currentVol,
      currency: yahooQuote?.currency ?? 'USD',
      weeklyScore,
      verdict: masterVerdict(weeklyScore),
      confidence,
      momentumLabel: momentumResult.label,
      trendLabel: trendResult.label,
      relativeStrengthLabel: rsResult.label,
      riskRewardStatus: rrResult.status,
    };
  } catch {
    return null;
  }
}

function generateSummary(analysis: Omit<WeeklyOpportunityAnalysis, 'summary'>): string {
  const parts: string[] = [];

  parts.push(
    `${analysis.symbol} shows ${analysis.momentum.label.toLowerCase()} momentum over the past 5–20 sessions`
  );

  if (analysis.trend.label.includes('Uptrend')) {
    parts.push(`with ${analysis.trend.label.toLowerCase()} structure above key moving averages`);
  } else if (analysis.trend.label.includes('Downtrend')) {
    parts.push(`while broader trend remains ${analysis.trend.label.toLowerCase()}`);
  } else {
    parts.push('with mixed trend alignment across moving averages');
  }

  if (analysis.volume.relativeVolume != null && analysis.volume.relativeVolume >= 1.5) {
    parts.push(
      `Volume is ${analysis.volume.relativeVolume.toFixed(1)}x the 20-day average, suggesting elevated participation`
    );
  } else if (analysis.volume.label === 'Weak Volume') {
    parts.push('Volume remains below average, which may limit follow-through probability');
  }

  if (
    analysis.relativeStrength.label === 'Market Leader' ||
    analysis.relativeStrength.label === 'Strong'
  ) {
    parts.push(
      `Relative strength vs the S&P 500 (${analysis.relativeStrength.vsSpy20d?.toFixed(1) ?? '—'}% / 20d) indicates outperformance`
    );
  }

  if (analysis.riskReward.status === 'excellent' || analysis.riskReward.status === 'good') {
    parts.push(
      `Risk/reward structure appears favorable (${analysis.riskReward.ratio?.toFixed(1) ?? '—'}:1) for a 3–10 trading day swing horizon`
    );
  } else {
    parts.push('Current risk/reward structure is less compelling for short-term swing entries');
  }

  if (analysis.catalyst.earningsWithin14Days) {
    parts.push('Upcoming earnings may increase volatility — size positions accordingly');
  }

  if (analysis.marketAlignment.label.toLowerCase().includes('caution')) {
    parts.push('Broader market conditions suggest added caution');
  }

  parts.push(
    `Overall weekly setup score: ${analysis.masterScore.total}/100 (${analysis.masterScore.verdict}).`
  );
  parts.push('Technical probability assessment only — not a guarantee of outcome.');

  return parts.join('. ').replace(/\.\./g, '.');
}

function buildSparkline(candles: Candle[], days = 10): number[] {
  const slice = candles.slice(-days);
  if (slice.length === 0) return [];
  const first = slice[0].close;
  return slice.map((c) => ((c.close - first) / first) * 100);
}

function computeRiskReward(
  price: number,
  support: number | null,
  resistance: number | null
) {
  const entry = price;
  const stopLoss = support != null ? support * 0.985 : price * 0.96;
  const target = resistance ?? price + (price - stopLoss) * 2.5;

  const risk = Math.abs(entry - stopLoss);
  const reward = Math.abs(target - entry);
  if (risk === 0) {
    return { entry, stopLoss, target, riskPct: null, rewardPct: null, ratio: null };
  }

  return {
    entry,
    stopLoss,
    target,
    riskPct: (risk / entry) * 100,
    rewardPct: (reward / entry) * 100,
    ratio: reward / risk,
  };
}

export async function analyzeWeeklyOpportunity(
  symbol: string,
  isin?: string,
  eurSymbol?: string,
  name?: string
): Promise<WeeklyOpportunityAnalysis | null> {
  const cacheKey = `weekly:${symbol}:${isin ?? ''}:${eurSymbol ?? ''}`;
  const cached = cache.get<WeeklyOpportunityAnalysis>(cacheKey);
  if (cached) return cached;

  const usSymbol = await resolveUsSymbol(symbol, eurSymbol, name);
  const quote = await marketDataService.getQuote(symbol, isin ?? resolveIsin(symbol), eurSymbol, name);
  if (!quote) return null;

  const profile = await fetchFinnhubProfile(usSymbol);
  const stockName = name ?? profile?.name ?? quote.name;
  const sectorEtf = resolveSectorEtf(profile?.sector);

  const [stockCandles, spyCandles, nasdaqCandles, sectorCandles, vixCandles] = await Promise.all([
    fetchDailyCandles(usSymbol),
    yahoo.getYahooDailyHistory(BENCHMARKS.spy),
    yahoo.getYahooDailyHistory(BENCHMARKS.nasdaq),
    sectorEtf ? yahoo.getYahooDailyHistory(sectorEtf) : Promise.resolve([]),
    yahoo.getYahooDailyHistory(BENCHMARKS.vix),
  ]);

  if (stockCandles.length < 20) return null;

  const price = quote.price;
  const ma20 = lastSma(stockCandles, 20);
  const ma50 = lastSma(stockCandles, 50);
  const ma200 = lastSma(stockCandles, 200);
  const pct5d = pctChangeOverDays(stockCandles, 5);
  const pct10d = pctChangeOverDays(stockCandles, 10);
  const pct20d = pctChangeOverDays(stockCandles, 20);
  const rsi14 = rsi(stockCandles);
  const atr14 = atr(stockCandles);
  const atrPct = atr14 != null && price > 0 ? (atr14 / price) * 100 : null;

  const momentumResult = classifyMomentum(pct5d, pct10d, price, ma20);
  const trendResult = classifyTrend(price, ma20, ma50, ma200);

  const currentVol = stockCandles[stockCandles.length - 1].volume;
  const avg20dVol = averageVolume(stockCandles, 20);
  const relVol = avg20dVol && avg20dVol > 0 ? currentVol / avg20dVol : null;
  const volumeResult = classifyVolume(relVol);

  const levels = calculateLevels(stockCandles, price);
  const distSupport =
    levels.nearestSupport != null ? ((price - levels.nearestSupport) / price) * 100 : null;
  const distResistance =
    levels.nearestResistance != null
      ? ((levels.nearestResistance - price) / price) * 100
      : null;
  const srTag = classifySupportTag(price, levels.nearestSupport, levels.nearestResistance);
  const srScore = scoreSupportResistance(distSupport, distResistance, srTag);

  const spy5d = pctChangeOverDays(spyCandles, 5);
  const spy20d = pctChangeOverDays(spyCandles, 20);
  const nasdaq20d = pctChangeOverDays(nasdaqCandles, 20);
  const sector20d = sectorCandles.length > 20 ? pctChangeOverDays(sectorCandles, 20) : null;
  const vsSpy5d = pct5d != null && spy5d != null ? pct5d - spy5d : null;
  const vsSpy20d = pct20d != null && spy20d != null ? pct20d - spy20d : null;
  const vsNasdaq20d = pct20d != null && nasdaq20d != null ? pct20d - nasdaq20d : null;
  const vsSector20d = pct20d != null && sector20d != null ? pct20d - sector20d : null;
  const rsResult = classifyRelativeStrength(vsSpy20d);

  const volResult = classifyVolatility(atrPct);

  const rr = computeRiskReward(price, levels.nearestSupport, levels.nearestResistance);
  const rrResult = classifyRiskReward(rr.ratio);

  const catalyst = await analyzeCatalysts({
    symbol: usSymbol,
    name: stockName,
    sector: profile?.sector,
    sectorMomentumPct: sector20d,
  });

  const spyMa20 = lastSma(spyCandles, 20);
  const spyPrice = spyCandles[spyCandles.length - 1]?.close ?? null;
  const spyAboveMa20 = spyPrice != null && spyMa20 != null ? spyPrice > spyMa20 : null;
  const sectorMa20 = sectorCandles.length >= 20 ? lastSma(sectorCandles, 20) : null;
  const sectorPrice = sectorCandles[sectorCandles.length - 1]?.close ?? null;
  const sectorTrendingUp =
    sectorPrice != null && sectorMa20 != null ? sectorPrice > sectorMa20 : null;
  const vixLevel = vixCandles[vixCandles.length - 1]?.close ?? null;
  const vixCondition =
    vixLevel == null ? 'unknown' : vixLevel < 18 ? 'low' : vixLevel < 28 ? 'elevated' : 'high';

  let marketScore = 50;
  let marketLabel = 'Mixed market conditions';
  if (spyAboveMa20 && sectorTrendingUp) {
    marketScore = 85;
    marketLabel = 'Favorable market conditions — index and sector above 20MA';
  } else if (spyAboveMa20 === false) {
    marketScore = 30;
    marketLabel = 'Caution: weak broader market (S&P 500 below 20MA)';
  }
  if (vixCondition === 'high') {
    marketScore -= 15;
    marketLabel += ' · elevated VIX';
  }

  const breakdown = {
    momentum: momentumResult.score,
    trend: trendResult.score,
    volume: volumeResult.score,
    relativeStrength: rsResult.score,
    riskReward: rrResult.score,
    catalyst: catalyst.score,
    marketAlignment: clampScore(marketScore),
  };

  const weightedTotal =
    breakdown.momentum * 0.2 +
    breakdown.trend * 0.2 +
    breakdown.volume * 0.15 +
    breakdown.relativeStrength * 0.15 +
    breakdown.riskReward * 0.15 +
    breakdown.catalyst * 0.1 +
    breakdown.marketAlignment * 0.05;

  const total = clampScore(weightedTotal);
  const confidence = clampScore(
    (stockCandles.length >= 200 ? 30 : stockCandles.length >= 100 ? 20 : 10) +
      (catalyst.headlines.length >= 2 ? 20 : 10) +
      (ma200 != null ? 25 : 10) +
      total * 0.25
  );

  const dataQuality: WeeklyOpportunityAnalysis['dataQuality'] =
    stockCandles.length >= 200 && ma200 != null
      ? 'full'
      : stockCandles.length >= 100
        ? 'partial'
        : 'limited';

  const result: WeeklyOpportunityAnalysis = {
    symbol,
    name: stockName,
    price,
    currency: quote.currency,
    generatedAt: new Date().toISOString(),
    holdingHorizon: '3–10 trading days',
    dataQuality,
    momentum: {
      pct5d,
      pct10d,
      pct20d,
      rsi14,
      label: momentumResult.label,
      score: momentumResult.score,
      sparkline: buildSparkline(stockCandles),
    },
    trend: {
      ma20,
      ma50,
      ma200,
      priceVsMa20: ma20 != null ? (price > ma20 ? 'above' : 'below') : 'unknown',
      priceVsMa50: ma50 != null ? (price > ma50 ? 'above' : 'below') : 'unknown',
      priceVsMa200: ma200 != null ? (price > ma200 ? 'above' : 'below') : 'unknown',
      label: trendResult.label,
      score: trendResult.score,
    },
    volume: {
      current: currentVol,
      avg20d: avg20dVol,
      relativeVolume: relVol,
      label: volumeResult.label,
      score: volumeResult.score,
    },
    supportResistance: {
      nearestSupport: levels.nearestSupport,
      nearestResistance: levels.nearestResistance,
      distanceToSupportPct: distSupport,
      distanceToResistancePct: distResistance,
      breakoutPotential:
        srTag === 'Near breakout' || srTag === 'Breakout in progress'
          ? 'high'
          : srTag === 'Testing support'
            ? 'moderate'
            : 'low',
      tag: srTag,
      score: srScore,
    },
    relativeStrength: {
      vsSpy5d,
      vsSpy20d,
      vsNasdaq20d,
      vsSector20d,
      sectorEtf,
      label: rsResult.label,
      score: rsResult.score,
    },
    volatility: {
      atr14,
      atrPct,
      expectedWeeklyMovePct: atrPct != null ? atrPct * Math.sqrt(5) : null,
      label: volResult.label,
      score: volResult.score,
    },
    riskReward: {
      entry: rr.entry,
      stopLoss: rr.stopLoss,
      target: rr.target,
      riskPct: rr.riskPct,
      rewardPct: rr.rewardPct,
      ratio: rr.ratio,
      status: rrResult.status,
      score: rrResult.score,
    },
    catalyst,
    marketAlignment: {
      spyAboveMa20,
      sectorTrendingUp,
      vixLevel,
      vixCondition,
      label: marketLabel,
      score: clampScore(marketScore),
    },
    masterScore: {
      total,
      verdict: masterVerdict(total),
      confidence,
      breakdown,
    },
    summary: '',
  };

  result.summary = generateSummary(result);
  cache.set(cacheKey, result);
  return result;
}
