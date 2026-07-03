import { Router } from 'express';
import { marketDataService } from '../services/marketDataService.js';
import { getTop300Ranked, scoreSingleStock } from '../services/top50Service.js';
import { resolveGettexTradingViewUrl } from '../services/tradingViewService.js';
import { analyzeWeeklyOpportunity } from '../services/tradingAnalysis/weeklyOpportunityService.js';
import { getTop300WeeklyRanking, warmWeeklyRankingCache } from '../services/weeklyRankingService.js';
import type { ChartInterval } from '../types.js';

const router = Router();

async function handleTop300(req: import('express').Request, res: import('express').Response) {
  const refresh = req.query.refresh === 'true';
  try {
    const rows = await getTop300Ranked(refresh);
    res.json(rows);
  } catch (err) {
    console.error('Top300 error:', err);
    res.status(500).json({ error: 'Failed to load top 300 stocks' });
  }
}

router.get('/top300-weekly', async (req, res) => {
  const refresh = req.query.refresh === 'true';
  try {
    const result = getTop300WeeklyRanking(refresh);
    if (Array.isArray(result)) {
      res.json(result);
      return;
    }
    res.status(202).json(result);
  } catch (err) {
    console.error('Top300 weekly ranking error:', err);
    res.status(500).json({ error: 'Failed to load weekly rankings' });
  }
});

router.get('/top300', handleTop300);
router.get('/top200', handleTop300);
router.get('/top100', handleTop300);
router.get('/top50', handleTop300);

router.get('/weekly-opportunity/:symbol', async (req, res) => {
  const symbol = req.params.symbol;
  const isin = req.query.isin ? String(req.query.isin) : undefined;
  const name = req.query.name ? String(req.query.name) : undefined;
  const eurSymbol = req.query.eurSymbol ? String(req.query.eurSymbol) : undefined;

  try {
    const result = await analyzeWeeklyOpportunity(symbol, isin, eurSymbol, name);
    if (!result) {
      res.status(404).json({ error: 'Weekly opportunity analysis not available' });
      return;
    }
    res.json(result);
  } catch (err) {
    console.error('Weekly opportunity error:', err);
    res.status(500).json({ error: 'Failed to analyze weekly opportunity' });
  }
});

router.get('/tradingview/:symbol', async (req, res) => {
  const symbol = req.params.symbol;
  const isin = req.query.isin ? String(req.query.isin) : undefined;
  const name = req.query.name ? String(req.query.name) : undefined;
  const eurSymbol = req.query.eurSymbol ? String(req.query.eurSymbol) : undefined;

  try {
    const result = await resolveGettexTradingViewUrl(symbol, isin, name, eurSymbol);
    if (!result) {
      res.status(404).json({ error: 'GETTEX TradingView symbol not found' });
      return;
    }
    res.json(result);
  } catch (err) {
    console.error('TradingView GETTEX resolve error:', err);
    res.status(500).json({ error: 'Failed to resolve TradingView GETTEX symbol' });
  }
});

router.get('/score/:symbol', async (req, res) => {
  const symbol = req.params.symbol;
  const isin = req.query.isin ? String(req.query.isin) : undefined;
  const eurSymbol = req.query.eurSymbol ? String(req.query.eurSymbol) : undefined;
  const name = req.query.name ? String(req.query.name) : undefined;

  try {
    const result = await scoreSingleStock(
      { symbol, name: name ?? symbol },
      { isin, eurSymbol, name }
    );
    if (!result) {
      res.status(404).json({ error: 'Score not available' });
      return;
    }
    res.json(result);
  } catch (err) {
    console.error('Score error:', err);
    res.status(500).json({ error: 'Score fetch failed' });
  }
});

router.get('/search', async (req, res) => {
  const q = String(req.query.q ?? '').trim();
  if (!q) {
    res.json([]);
    return;
  }

  try {
    const results = await marketDataService.search(q);
    res.json(results);
  } catch (err) {
    console.error('Search error:', err);
    res.status(500).json({ error: 'Search failed' });
  }
});

router.get('/quote/:symbol', async (req, res) => {
  const symbol = req.params.symbol;
  const isin = req.query.isin ? String(req.query.isin) : undefined;
  const eurSymbol = req.query.eurSymbol ? String(req.query.eurSymbol) : undefined;
  const name = req.query.name ? String(req.query.name) : undefined;

  try {
    const quote = await marketDataService.getQuote(symbol, isin, eurSymbol, name);
    if (!quote) {
      res.status(404).json({ error: 'Quote not found' });
      return;
    }
    res.json(quote);
  } catch (err) {
    console.error('Quote error:', err);
    res.status(500).json({ error: 'Quote fetch failed' });
  }
});

router.get('/candles/:symbol', async (req, res) => {
  const symbol = req.params.symbol;
  const interval = String(req.query.interval ?? '1D').toUpperCase() as ChartInterval;
  const isin = req.query.isin ? String(req.query.isin) : undefined;
  const eurSymbol = req.query.eurSymbol ? String(req.query.eurSymbol) : undefined;
  const name = req.query.name ? String(req.query.name) : undefined;

  if (!['1D', '1W', '1M'].includes(interval)) {
    res.status(400).json({ error: 'Invalid interval. Use 1D, 1W, or 1M' });
    return;
  }

  try {
    const candles = await marketDataService.getCandles(symbol, interval, isin, eurSymbol, name);
    res.json(candles);
  } catch (err) {
    console.error('Candles error:', err);
    res.status(500).json({ error: 'Candles fetch failed' });
  }
});

export default router;
