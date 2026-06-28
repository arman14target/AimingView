import axios from 'axios';
import type { Candle, ChartInterval, SearchResult, StockQuote } from '../types.js';

const GETEX_BASE = 'https://www.gettex.de';

/** Scrape gettex.de for broker-aligned German venue prices (no public REST API). */
export async function getGettexQuote(isin: string): Promise<StockQuote | null> {
  try {
    const { data: html } = await axios.get(`${GETEX_BASE}/en/stock/${isin}/`, {
      headers: { 'User-Agent': 'AimingView/1.0' },
      timeout: 8000,
    });

    const jsonMatch = html.match(/window\.__INITIAL_STATE__\s*=\s*(\{[\s\S]*?\});/);
    if (jsonMatch) {
      const state = JSON.parse(jsonMatch[1]);
      const stock = state?.stock ?? state?.instrument ?? state?.data?.stock;
      if (stock?.lastPrice != null || stock?.last_price != null) {
        const price = Number(stock.lastPrice ?? stock.last_price);
        const change = Number(stock.priceChange ?? stock.price_change ?? 0);
        const changePct = Number(stock.percentChange ?? stock.percent_change ?? 0);
        return {
          symbol: stock.ticker ?? stock.symbol ?? isin,
          name: stock.displayName ?? stock.display_name ?? stock.name ?? isin,
          price,
          change,
          changePercent: changePct,
          high: Number(stock.highPrice ?? stock.high_price ?? price),
          low: Number(stock.lowPrice ?? stock.low_price ?? price),
          open: Number(stock.openPrice ?? stock.open_price ?? price),
          previousClose: price - change,
          volume: Number(stock.turnover ?? stock.volume ?? 0),
          currency: 'EUR',
          source: 'gettex',
        };
      }
    }

    // Fallback: parse embedded price fields from HTML
    const lastPrice = extractNumber(html, /"lastPrice"\s*:\s*([\d.]+)/);
    if (lastPrice == null) return null;

    const change = extractNumber(html, /"priceChange"\s*:\s*([-\d.]+)/) ?? 0;
    const changePct = extractNumber(html, /"percentChange"\s*:\s*([-\d.]+)/) ?? 0;
    const ticker = extractString(html, /"ticker"\s*:\s*"([^"]+)"/) ?? isin;
    const name = extractString(html, /"displayName"\s*:\s*"([^"]+)"/) ?? ticker;

    return {
      symbol: ticker,
      name,
      price: lastPrice,
      change,
      changePercent: changePct,
      high: extractNumber(html, /"highPrice"\s*:\s*([\d.]+)/) ?? lastPrice,
      low: extractNumber(html, /"lowPrice"\s*:\s*([\d.]+)/) ?? lastPrice,
      open: extractNumber(html, /"openPrice"\s*:\s*([\d.]+)/) ?? lastPrice,
      previousClose: lastPrice - change,
      volume: extractNumber(html, /"turnover"\s*:\s*([\d.]+)/) ?? 0,
      currency: 'EUR',
      source: 'gettex',
    };
  } catch {
    return null;
  }
}

export async function searchGettex(query: string): Promise<SearchResult[]> {
  try {
    const { data: html } = await axios.get(`${GETEX_BASE}/en/search/`, {
      params: { q: query },
      headers: { 'User-Agent': 'AimingView/1.0' },
      timeout: 8000,
    });

    const results: SearchResult[] = [];
    const regex = /"isin"\s*:\s*"([^"]+)"[^}]*"ticker"\s*:\s*"([^"]+)"[^}]*"displayName"\s*:\s*"([^"]+)"/g;
    let match;
    while ((match = regex.exec(html)) !== null && results.length < 10) {
      results.push({
        isin: match[1],
        symbol: match[2],
        name: match[3],
        exchange: 'GETEX',
      });
    }
    return results;
  } catch {
    return [];
  }
}

export async function getGettexCandles(_isin: string, _interval: ChartInterval): Promise<Candle[]> {
  // gettex page does not expose historical candles; return empty for fallback chain
  return [];
}

function extractNumber(html: string, pattern: RegExp): number | null {
  const m = html.match(pattern);
  return m ? Number(m[1]) : null;
}

function extractString(html: string, pattern: RegExp): string | null {
  const m = html.match(pattern);
  return m ? m[1] : null;
}
