# AimingView

Professional trading analysis dashboard — Top 200 ranked opportunities + per-stock technical deep-dive.

## Pages

| Route | Page |
|-------|------|
| `/` | **Top 200 Dashboard** — ranked table by AI trade score |
| `/stock/:ticker` | **Stock Detail** — chart, levels, checklist, risk management |

## Features

### Page 1 — Top 200 Dashboard
- 200 US large-cap stocks (S&P subset)
- Live price, change %, volume, trend
- **AI Trading Score (0–100)** — deterministic, structure-based
- Sorted by score (best setup = rank #1)
- Click row → stock detail

### Page 2 — Stock Detail
- Price card + candlestick chart (1D / 1W / 1M)
- Technical analysis: trend, key levels, volume
- Stop loss, TP1/TP2 on chart
- Trading checklist → **Trade Quality: High** or **Low / Avoid**

### AI Score Model (weights)
| Factor | Weight |
|--------|--------|
| Trend strength | 30% |
| Key level proximity | 25% |
| Volume strength | 20% |
| Volatility | 10% |
| Risk/reward | 15% |

- **80–100** = high quality setup
- **50–79** = neutral
- **&lt;50** = avoid

## Tech Stack

| Layer | Stack |
|-------|-------|
| Frontend | React 19, Vite, TypeScript, TailwindCSS, React Query |
| Charts | lightweight-charts |
| Backend | Node.js, Express (API proxy) |
| Data | Alpha Vantage, Finnhub, Yahoo Finance, Twelve Data, gettex.de |

## Quick Start

### 1. Install dependencies

```bash
# Root (concurrently)
npm install

# Client
cd client && npm install && cd ..

# Server
cd server && npm install && cd ..
```

### 2. Configure API keys (optional but recommended)

```bash
cp server/.env.example server/.env
```

Edit `server/.env`:

```env
PORT=3001
ALPHA_VANTAGE_API_KEY=your_key    # https://www.alphavantage.co/support/#api-key
FINNHUB_API_KEY=your_key          # https://finnhub.io/register (free)
TWELVE_DATA_API_KEY=your_key      # https://twelvedata.com/pricing (optional)
```

**Without API keys**, Yahoo Finance proxy still works for most US tickers. German gettex prices used when ISIN found in search.

### 3. Run locally

```bash
# From project root — starts API (:3001) + Vite (:5173)
npm run dev
```

Open **http://localhost:5173**

### Run separately

```bash
# Terminal 1
cd server && npm run dev

# Terminal 2
cd client && npm run dev
```

## Architecture

```
client/src/
  pages/          Dashboard.tsx, StockDetail.tsx
  components/     StockTable, StockRow, TradingScoreBadge, StockChart, …
  services/       marketDataProvider, scoringEngine, technicalAnalysis
  utils/          calculateScore, trendDetection, volumeAnalysis, riskReward
  hooks/          useTopStocks, useStockData

server/src/
  data/           top200.ts (200 tickers)
  scoring/        scoringEngine + analysis utils
  services/       top50Service, marketDataService
  providers/      alphaVantage, finnhub, yahoo, twelveData, gettex, frankfurt
```

### Data provider priority

**Quotes:** gettex (ISIN) → Alpha Vantage → Finnhub → Yahoo → Twelve Data

**Candles:** Yahoo → Finnhub → Alpha Vantage → Twelve Data

**Search:** All providers merged, deduped. Frankfurt/GETEX listings tagged `GETEX · EUR`.

Swap providers by editing `server/src/services/marketDataService.ts` or `client/src/services/marketDataProvider.ts`.

### EUR / GETEX pricing (Scalable Capital)

All prices display in **EUR** for alignment with German brokers (Scalable → GETEX).

| Priority | Source | Notes |
|----------|--------|-------|
| 1 | gettex.de (ISIN) | Direct scrape when available |
| 2 | **DXE / Xetra EUR** (e.g. `PRGD.XD` for PG) | Closest free match to Scalable GETEX |
| 3 | Frankfurt EUR (`.F`) | Fallback German listing |
| 4 | US listing + FX | USD→EUR via live EUR/USD (last resort) |

Charts and technical levels (SL, TP) use the same EUR price series.

## Trading Logic

| Rule | Implementation |
|------|----------------|
| Trend | Higher highs + higher lows = bullish; lower highs + lower lows = bearish |
| Support | Clustered swing lows below price |
| Resistance | Clustered swing highs above price |
| Volume | Current vs 20-period avg: high (>1.5x), low (<0.6x), normal |
| Stop loss | Below support (long) / above resistance (short) + 0.3% buffer |
| TP1 | Nearest opposite level |
| TP2 | Min 2R extension |
| Valid trade | All 5 checklist items true |

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/stock/top200` | Top 200 ranked by AI score (cached 10 min) |
| GET | `/api/stock/top200?refresh=true` | Force refresh cache |
| GET | `/api/stock/search?q=` | Symbol search |
| GET | `/api/stock/quote/:symbol?isin=` | Live quote |
| GET | `/api/stock/candles/:symbol?interval=1D\|1W\|1M&isin=` | OHLCV history |

## Notes

- **gettex alignment:** When search returns a gettex ISIN, quotes scrape gettex.de for broker-close pricing (EUR). No public gettex REST API exists.
- **Alpha Vantage demo key** is rate-limited; use your own free key for production use.
- **Not financial advice** — decision support tool for manual verification.

## Build for production

```bash
npm run build          # builds client to client/dist
cd server && npm run start   # API server
# Serve client/dist via any static host, proxy /api to :3001
```
