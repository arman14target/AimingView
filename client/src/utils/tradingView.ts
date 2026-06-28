const TRADINGVIEW_GETTEX_EXCHANGE = 'GETTEX';

export function buildTradingViewGettexChartUrl(ticker: string): string {
  const symbol = `${TRADINGVIEW_GETTEX_EXCHANGE}:${ticker.toUpperCase()}`;
  return `https://www.tradingview.com/chart/?symbol=${encodeURIComponent(symbol)}`;
}
