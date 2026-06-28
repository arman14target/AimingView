import * as gettex from '../providers/gettex.js';
import { resolveIsin } from '../data/stockIsins.js';
import { buildTradingViewGettexChartUrl } from '../utils/tradingView.js';

export async function resolveGettexTradingViewUrl(
  symbol: string,
  isin?: string,
  name?: string
): Promise<{ ticker: string; url: string } | null> {
  const resolvedIsin = isin ?? resolveIsin(symbol);

  if (resolvedIsin) {
    const quote = await gettex.getGettexQuote(resolvedIsin);
    if (quote?.symbol) {
      return { ticker: quote.symbol, url: buildTradingViewGettexChartUrl(quote.symbol) };
    }
  }

  for (const query of [name, symbol].filter((q): q is string => Boolean(q && q.length > 1))) {
    const results = await gettex.searchGettex(query);
    const normalizedSymbol = symbol.toUpperCase();
    const match =
      results.find((r) => r.symbol.toUpperCase() === normalizedSymbol) ??
      results.find((r) =>
        name ? r.name.toLowerCase().includes(name.toLowerCase()) : false
      ) ??
      results[0];

    if (match?.symbol) {
      return { ticker: match.symbol, url: buildTradingViewGettexChartUrl(match.symbol) };
    }
  }

  return null;
}
