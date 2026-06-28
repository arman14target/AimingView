import type { Candle } from '../types';

interface SwingPoint {
  index: number;
  price: number;
}

/** Detect local swing highs/lows for support and resistance. */
function findSwingPoints(candles: Candle[], lookback = 3): { highs: SwingPoint[]; lows: SwingPoint[] } {
  const highs: SwingPoint[] = [];
  const lows: SwingPoint[] = [];

  for (let i = lookback; i < candles.length - lookback; i++) {
    const slice = candles.slice(i - lookback, i + lookback + 1);
    const high = candles[i].high;
    const low = candles[i].low;

    if (slice.every((c) => high >= c.high)) {
      highs.push({ index: i, price: high });
    }
    if (slice.every((c) => low <= c.low)) {
      lows.push({ index: i, price: low });
    }
  }

  return { highs, lows };
}

function clusterLevels(prices: number[], tolerance = 0.015): number[] {
  if (prices.length === 0) return [];

  const sorted = [...prices].sort((a, b) => a - b);
  const clusters: number[][] = [[sorted[0]]];

  for (let i = 1; i < sorted.length; i++) {
    const lastCluster = clusters[clusters.length - 1];
    const avg = lastCluster.reduce((s, p) => s + p, 0) / lastCluster.length;
    if (Math.abs(sorted[i] - avg) / avg <= tolerance) {
      lastCluster.push(sorted[i]);
    } else {
      clusters.push([sorted[i]]);
    }
  }

  return clusters
    .map((c) => c.reduce((s, p) => s + p, 0) / c.length)
    .sort((a, b) => a - b);
}

export function calculateLevels(candles: Candle[], currentPrice: number) {
  const recent = candles.slice(-60);
  const { highs, lows } = findSwingPoints(recent);

  const support = clusterLevels(lows.map((l) => l.price).filter((p) => p < currentPrice));
  const resistance = clusterLevels(highs.map((h) => h.price).filter((p) => p > currentPrice));

  const nearestSupport = support.length > 0 ? support[support.length - 1] : null;
  const nearestResistance = resistance.length > 0 ? resistance[0] : null;

  const breakoutZones: { price: number; direction: 'up' | 'down' }[] = [];
  if (nearestResistance) {
    breakoutZones.push({ price: nearestResistance, direction: 'up' });
  }
  if (nearestSupport) {
    breakoutZones.push({ price: nearestSupport, direction: 'down' });
  }

  return {
    support,
    resistance,
    nearestSupport,
    nearestResistance,
    breakoutZones,
  };
}
