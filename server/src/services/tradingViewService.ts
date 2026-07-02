import * as gettex from '../providers/gettex.js';
import { resolveIsin } from '../data/stockIsins.js';
import { buildTradingViewGettexChartUrl } from '../utils/tradingView.js';

function normalizeGettexTicker(ticker: string): string {
  return ticker.toUpperCase().replace(/\.(F|XF|XD|DE)$/i, '');
}

function pickGettexMatch(
  results: Awaited<ReturnType<typeof gettex.searchGettex>>,
  symbol: string,
  isin?: string,
  name?: string,
  eurSymbol?: string
) {
  if (results.length === 0) return null;

  const normalizedSymbol = symbol.toUpperCase();
  const normalizedEur = eurSymbol ? normalizeGettexTicker(eurSymbol) : undefined;

  if (isin) {
    const byIsin = results.find((r) => r.isin?.toUpperCase() === isin.toUpperCase());
    if (byIsin?.symbol) return byIsin;
  }

  if (normalizedEur) {
    const byEur = results.find(
      (r) => normalizeGettexTicker(r.symbol) === normalizedEur
    );
    if (byEur?.symbol) return byEur;
  }

  const byTicker = results.find((r) => r.symbol.toUpperCase() === normalizedSymbol);
  if (byTicker?.symbol) return byTicker;

  if (name) {
    const lowered = name.toLowerCase().replace(/\+/g, ' ').trim();
    const byName = results.find((r) => {
      const resultName = r.name.toLowerCase();
      return resultName.includes(lowered) || lowered.includes(resultName);
    });
    if (byName?.symbol) return byName;
  }

  return results.length === 1 ? results[0] : null;
}

export async function resolveGettexTradingViewUrl(
  symbol: string,
  isin?: string,
  name?: string,
  eurSymbol?: string
): Promise<{ ticker: string; url: string } | null> {
  const resolvedIsin = isin ?? resolveIsin(symbol);

  if (resolvedIsin) {
    const quote = await gettex.getGettexQuote(resolvedIsin);
    if (quote?.symbol) {
      return { ticker: quote.symbol, url: buildTradingViewGettexChartUrl(quote.symbol) };
    }
  }

  for (const query of [eurSymbol, name?.replace(/\+/g, ' ').trim(), symbol].filter(
    (q): q is string => Boolean(q && q.length > 1)
  )) {
    const results = await gettex.searchGettex(query);
    const match = pickGettexMatch(results, symbol, resolvedIsin, name, eurSymbol);

    if (match?.symbol) {
      return { ticker: match.symbol, url: buildTradingViewGettexChartUrl(match.symbol) };
    }
  }

  return null;
}
