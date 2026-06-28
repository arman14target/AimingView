import axios from 'axios';
import type { SearchResult } from '../types.js';

/** DXE = Xetra/GETEX-style EUR listings on Yahoo (closest match to Scalable Capital). */
const EUR_EXCHANGES = new Set(['DXE', 'FRA', 'GER', 'MUN', 'STU', 'XETRA', 'GETEX', 'MIL']);

const EXCHANGE_PRIORITY: Record<string, number> = {
  DXE: 0,
  FRA: 1,
  GER: 2,
  MUN: 3,
  STU: 4,
  XETRA: 5,
  GETEX: 6,
  MIL: 7,
};

interface YahooQuoteHit {
  symbol: string;
  shortname?: string;
  longname?: string;
  exchange?: string;
  quoteType?: string;
}

function isEurListing(q: YahooQuoteHit): boolean {
  return ['EQUITY', 'ETF'].includes(q.quoteType ?? '') && EUR_EXCHANGES.has(q.exchange ?? '');
}

function nameTokens(name?: string): string[] {
  if (!name) return [];
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 2);
}

function scoreListing(q: YahooQuoteHit, symbol: string, name?: string): number {
  const exchange = q.exchange ?? '';
  let score = EXCHANGE_PRIORITY[exchange] ?? 50;

  const base = symbol.replace(/\.(F|DE|MU|HA|SG|DU|BE|XD|MIL)$/i, '').toUpperCase();
  const ySymbol = q.symbol.toUpperCase();
  if (ySymbol === symbol.toUpperCase()) score -= 20;
  else if (ySymbol.startsWith(base) || ySymbol.includes(base)) score -= 10;

  const tokens = nameTokens(name);
  if (tokens.length > 0) {
    const label = `${q.shortname ?? ''} ${q.longname ?? ''}`.toLowerCase();
    const matches = tokens.filter((t) => label.includes(t)).length;
    if (matches >= 2) score -= 15;
    else if (matches === 1) score -= 8;
  }

  return score;
}

function pickBestEurListing(
  quotes: YahooQuoteHit[],
  symbol: string,
  name?: string
): YahooQuoteHit | undefined {
  const eurQuotes = quotes.filter(isEurListing);
  if (eurQuotes.length === 0) return undefined;

  return [...eurQuotes].sort(
    (a, b) => scoreListing(a, symbol, name) - scoreListing(b, symbol, name)
  )[0];
}

/** Resolve Scalable/GETEX-aligned EUR ticker (prefers DXE e.g. PRGD.XD for PG). */
export async function searchFrankfurtListings(query: string): Promise<SearchResult[]> {
  try {
    const { data } = await axios.get('https://query1.finance.yahoo.com/v1/finance/search', {
      params: { q: query, quotesCount: 25, newsCount: 0 },
      headers: { 'User-Agent': 'Mozilla/5.0' },
      timeout: 8000,
    });

    return (data?.quotes ?? [])
      .filter(isEurListing)
      .sort((a: YahooQuoteHit, b: YahooQuoteHit) => scoreListing(a, query, query) - scoreListing(b, query, query))
      .slice(0, 10)
      .map((q: YahooQuoteHit) => ({
        symbol: q.symbol,
        name: q.shortname ?? q.longname ?? q.symbol,
        exchange: 'GETEX',
        eurSymbol: q.symbol,
      }));
  } catch {
    return [];
  }
}

export async function resolveFrankfurtSymbol(
  symbol: string,
  name?: string
): Promise<string | null> {
  if (/\.(F|DE|MU|HA|SG|DU|BE|XD)$/i.test(symbol)) return symbol;

  const queries = [name, `${symbol} ${name ?? ''}`.trim(), symbol].filter(
    (q) => q && q.length > 1
  ) as string[];

  let best: YahooQuoteHit | undefined;

  for (const query of queries) {
    try {
      const { data } = await axios.get('https://query1.finance.yahoo.com/v1/finance/search', {
        params: { q: query, quotesCount: 25, newsCount: 0 },
        headers: { 'User-Agent': 'Mozilla/5.0' },
        timeout: 8000,
      });

      const hit = pickBestEurListing(data?.quotes ?? [], symbol, name);
      if (!hit) continue;

      if (!best || scoreListing(hit, symbol, name) < scoreListing(best, symbol, name)) {
        best = hit;
      }
    } catch {
      continue;
    }
  }

  return best?.symbol ?? null;
}

export function isGetexExchange(exchange?: string): boolean {
  return EUR_EXCHANGES.has(exchange ?? '') || exchange === 'GETEX';
}
