import type { Candle, StockQuote } from '../types.js';
import { getUsdToEurRate, usdToEur } from './fx.js';

export async function normalizeQuoteToEur(quote: StockQuote): Promise<StockQuote> {
  if (quote.currency === 'EUR') {
    return { ...quote, currency: 'EUR' };
  }

  if (quote.currency !== 'USD') {
    return quote;
  }

  const rate = await getUsdToEurRate();
  const convert = (v: number) => usdToEur(v, rate);

  return {
    ...quote,
    price: convert(quote.price),
    change: convert(quote.change),
    high: convert(quote.high),
    low: convert(quote.low),
    open: convert(quote.open),
    previousClose: convert(quote.previousClose),
    currency: 'EUR',
    source: `${quote.source} (USD→EUR)`,
  };
}

export async function normalizeCandlesToEur(candles: Candle[], currency = 'USD'): Promise<Candle[]> {
  if (currency === 'EUR') return candles;
  if (currency !== 'USD') return candles;

  const rate = await getUsdToEurRate();
  const convert = (v: number) => usdToEur(v, rate);

  return candles.map((c) => ({
    ...c,
    open: convert(c.open),
    high: convert(c.high),
    low: convert(c.low),
    close: convert(c.close),
  }));
}
