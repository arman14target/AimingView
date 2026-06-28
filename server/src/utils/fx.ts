import axios from 'axios';

let cachedRate: { rate: number; fetchedAt: number } | null = null;
const CACHE_MS = 5 * 60 * 1000;

/** EURUSD=X price = USD per 1 EUR. Convert USD amounts to EUR via division. */
export async function getUsdToEurRate(): Promise<number> {
  if (cachedRate && Date.now() - cachedRate.fetchedAt < CACHE_MS) {
    return cachedRate.rate;
  }

  try {
    const { data } = await axios.get(
      'https://query1.finance.yahoo.com/v8/finance/chart/EURUSD=X',
      {
        params: { interval: '1d', range: '1d' },
        headers: { 'User-Agent': 'Mozilla/5.0' },
        timeout: 8000,
      }
    );

    const price = data?.chart?.result?.[0]?.meta?.regularMarketPrice;
    if (!price || price <= 0) return 0.92;

    cachedRate = { rate: price, fetchedAt: Date.now() };
    return price;
  } catch {
    return 0.92;
  }
}

export function usdToEur(amount: number, eurUsdRate: number): number {
  if (eurUsdRate <= 0) return amount;
  return amount / eurUsdRate;
}
