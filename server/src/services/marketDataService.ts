import type { Candle, ChartInterval, MarketDataProvider, SearchResult, StockQuote } from '../types.js';
import * as alphaVantage from '../providers/alphaVantage.js';
import * as finnhub from '../providers/finnhub.js';
import * as gettex from '../providers/gettex.js';
import * as frankfurt from '../providers/frankfurt.js';
import * as yahoo from '../providers/yahoo.js';
import * as twelveData from '../providers/twelveData.js';
import { normalizeCandlesToEur, normalizeQuoteToEur } from '../utils/normalizeEur.js';
import { isGetexExchange } from '../providers/frankfurt.js';
import { resolveIsin } from '../data/stockIsins.js';

function dedupeResults(results: SearchResult[]): SearchResult[] {
  const seen = new Set<string>();
  return results.filter((r) => {
    const key = `${r.symbol}:${r.isin ?? r.eurSymbol ?? r.exchange ?? ''}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function enrichWithEurSymbol(results: SearchResult[]): SearchResult[] {
  const eurByName = new Map<string, SearchResult>();

  for (const r of results) {
    if (r.eurSymbol || isGetexExchange(r.exchange)) {
      const key = nameTokens(r.name)[0];
      if (key) eurByName.set(key, { ...r, exchange: 'GETEX', eurSymbol: r.eurSymbol ?? r.symbol });
    }
  }

  return results.map((r) => {
    if (r.eurSymbol || isGetexExchange(r.exchange)) {
      return { ...r, exchange: 'GETEX', eurSymbol: r.eurSymbol ?? r.symbol };
    }

    const key = nameTokens(r.name)[0];
    const eur = key ? eurByName.get(key) : undefined;
    return eur ? { ...r, eurSymbol: eur.eurSymbol, exchange: 'GETEX' } : r;
  });
}

function nameTokens(name: string): string[] {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 2);
}

async function resolveTradingSymbol(
  symbol: string,
  isin?: string,
  eurSymbol?: string,
  name?: string
): Promise<string> {
  if (eurSymbol) return eurSymbol;
  const frankfurtSymbol = await frankfurt.resolveFrankfurtSymbol(symbol, name);
  if (frankfurtSymbol) return frankfurtSymbol;
  return symbol;
}

/** GETEX-first EUR market data for Scalable Capital style trading. */
export const marketDataService: MarketDataProvider = {
  name: 'composite',

  async search(query: string): Promise<SearchResult[]> {
    const trimmed = query.trim();
    if (!trimmed) return [];

    const [gettexResults, frankfurtResults, finnhubResults, avResults, yahooResults, twelveResults] =
      await Promise.all([
        gettex.searchGettex(trimmed),
        frankfurt.searchFrankfurtListings(trimmed),
        finnhub.searchFinnhub(trimmed),
        alphaVantage.searchAlphaVantage(trimmed),
        yahoo.searchYahoo(trimmed),
        twelveData.searchTwelveData(trimmed),
      ]);

    return enrichWithEurSymbol(
      dedupeResults([
        ...gettexResults.map((r) => ({ ...r, exchange: 'GETEX' })),
        ...frankfurtResults,
        ...finnhubResults,
        ...avResults,
        ...yahooResults,
        ...twelveResults,
      ])
    ).slice(0, 12);
  },

  async getQuote(symbol: string, isin?: string, eurSymbol?: string, name?: string): Promise<StockQuote | null> {
    const resolvedIsin = isin ?? resolveIsin(symbol);

    if (resolvedIsin) {
      const gettexQuote = await gettex.getGettexQuote(resolvedIsin);
      if (gettexQuote) return gettexQuote;
    }

    const tradingSymbol = await resolveTradingSymbol(symbol, resolvedIsin, eurSymbol, name);
    const frankfurtQuote = await yahoo.getYahooQuote(tradingSymbol);
    if (frankfurtQuote?.currency === 'EUR') {
      const isDxe = tradingSymbol.toUpperCase().endsWith('.XD');
      return {
        ...frankfurtQuote,
        source: isDxe ? 'gettex (DXE EUR)' : 'gettex (Frankfurt EUR)',
      };
    }
    if (frankfurtQuote) {
      return normalizeQuoteToEur(frankfurtQuote);
    }

    const providers: Array<() => Promise<StockQuote | null>> = [
      () => alphaVantage.getAlphaVantageQuote(symbol),
      () => finnhub.getFinnhubQuote(symbol),
      () => yahoo.getYahooQuote(symbol),
      () => twelveData.getTwelveDataQuote(symbol),
    ];

    for (const fetch of providers) {
      const quote = await fetch();
      if (quote) return normalizeQuoteToEur(quote);
    }

    return null;
  },

  async getCandles(
    symbol: string,
    interval: ChartInterval,
    isin?: string,
    eurSymbol?: string,
    name?: string
  ): Promise<Candle[]> {
    const resolvedIsin = isin ?? resolveIsin(symbol);
    const tradingSymbol = await resolveTradingSymbol(symbol, resolvedIsin, eurSymbol, name);
    const frankfurtCandles = await yahoo.getYahooCandles(tradingSymbol, interval);

    if (frankfurtCandles.length > 0) {
      const metaQuote = await yahoo.getYahooQuote(tradingSymbol);
      const currency = metaQuote?.currency ?? 'EUR';
      return normalizeCandlesToEur(frankfurtCandles, currency);
    }

    const providers: Array<() => Promise<Candle[]>> = [
      () => yahoo.getYahooCandles(symbol, interval),
      () => finnhub.getFinnhubCandles(symbol, interval),
      () => alphaVantage.getAlphaVantageCandles(symbol, interval),
      () => twelveData.getTwelveDataCandles(symbol, interval),
    ];

    for (const fetch of providers) {
      const candles = await fetch();
      if (candles.length > 0) {
        return normalizeCandlesToEur(candles, 'USD');
      }
    }

    return [];
  },
};
