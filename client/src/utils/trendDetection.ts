import type { Candle, Trend } from '../types';

interface Swing {
  index: number;
  price: number;
}

function findSwings(candles: Candle[], lookback = 3): { highs: Swing[]; lows: Swing[] } {
  const highs: Swing[] = [];
  const lows: Swing[] = [];

  for (let i = lookback; i < candles.length - lookback; i++) {
    const window = candles.slice(i - lookback, i + lookback + 1);
    const high = candles[i].high;
    const low = candles[i].low;

    if (window.every((c) => high >= c.high)) highs.push({ index: i, price: high });
    if (window.every((c) => low <= c.low)) lows.push({ index: i, price: low });
  }

  return { highs, lows };
}

/** Higher highs + higher lows = bullish; lower highs + lower lows = bearish. */
export function detectTrend(candles: Candle[]): Trend {
  if (candles.length < 10) return 'sideways';

  const recent = candles.slice(-40);
  const { highs, lows } = findSwings(recent, 2);

  if (highs.length < 2 || lows.length < 2) return 'sideways';

  const lastTwoHighs = highs.slice(-2);
  const lastTwoLows = lows.slice(-2);

  const higherHighs = lastTwoHighs[1].price > lastTwoHighs[0].price;
  const higherLows = lastTwoLows[1].price > lastTwoLows[0].price;
  const lowerHighs = lastTwoHighs[1].price < lastTwoHighs[0].price;
  const lowerLows = lastTwoLows[1].price < lastTwoLows[0].price;

  if (higherHighs && higherLows) return 'bullish';
  if (lowerHighs && lowerLows) return 'bearish';
  return 'sideways';
}

export function getTrendLabel(trend: Trend): string {
  const labels: Record<Trend, string> = {
    bullish: 'Bullish',
    bearish: 'Bearish',
    sideways: 'Sideways / Range',
  };
  return labels[trend];
}
