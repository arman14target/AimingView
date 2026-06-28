import type { Candle, Trend } from '../types.js';

export function detectTrend(candles: Candle[]): Trend {
  if (candles.length < 10) return 'sideways';

  const recent = candles.slice(-40);
  const highs: number[] = [];
  const lows: number[] = [];

  for (let i = 2; i < recent.length - 2; i++) {
    const window = recent.slice(i - 2, i + 3);
    const high = recent[i].high;
    const low = recent[i].low;
    if (window.every((c) => high >= c.high)) highs.push(high);
    if (window.every((c) => low <= c.low)) lows.push(low);
  }

  if (highs.length < 2 || lows.length < 2) return 'sideways';

  const hh = highs[highs.length - 1] > highs[highs.length - 2];
  const hl = lows[lows.length - 1] > lows[lows.length - 2];
  const lh = highs[highs.length - 1] < highs[highs.length - 2];
  const ll = lows[lows.length - 1] < lows[lows.length - 2];

  if (hh && hl) return 'bullish';
  if (lh && ll) return 'bearish';
  return 'sideways';
}
