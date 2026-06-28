import type { Candle, VolumeLevel } from '../types';

const PERIOD = 20;

/** Classify volume vs 20-period average. */
export function analyzeVolume(candles: Candle[]): VolumeLevel {
  if (candles.length < PERIOD + 1) return 'normal';

  const volumes = candles.map((c) => c.volume).filter((v) => v > 0);
  if (volumes.length < PERIOD) return 'normal';

  const recent = volumes.slice(-PERIOD);
  const avg = recent.reduce((s, v) => s + v, 0) / recent.length;
  const current = volumes[volumes.length - 1];

  if (current >= avg * 1.5) return 'high';
  if (current <= avg * 0.6) return 'low';
  return 'normal';
}

export function getAverageVolume(candles: Candle[], period = PERIOD): number {
  const volumes = candles.slice(-period).map((c) => c.volume).filter((v) => v > 0);
  if (volumes.length === 0) return 0;
  return volumes.reduce((s, v) => s + v, 0) / volumes.length;
}

export function getVolumeRatio(candles: Candle[]): number {
  const avg = getAverageVolume(candles);
  if (avg === 0) return 1;
  const current = candles[candles.length - 1]?.volume ?? 0;
  return current / avg;
}
