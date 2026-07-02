import axios from 'axios';
import type { CatalystSentiment } from './types.js';

const FINNHUB_BASE = 'https://finnhub.io/api/v1';

const BULLISH_KEYWORDS = [
  'upgrade',
  'beat',
  'raises guidance',
  'partnership',
  'approval',
  'launch',
  'record',
  'breakthrough',
  'ai',
  'artificial intelligence',
];

const RISK_KEYWORDS = [
  'downgrade',
  'miss',
  'lawsuit',
  'investigation',
  'recall',
  'warning',
  'cut guidance',
  'layoff',
  'sec probe',
  'fda delay',
];

const SECTOR_ETF_MAP: Record<string, string> = {
  technology: 'XLK',
  'information technology': 'XLK',
  healthcare: 'XLV',
  'health care': 'XLV',
  financial: 'XLF',
  'financial services': 'XLF',
  energy: 'XLE',
  consumer: 'XLY',
  'consumer discretionary': 'XLY',
  'consumer staples': 'XLP',
  industrials: 'XLI',
  materials: 'XLB',
  utilities: 'XLU',
  'real estate': 'XLRE',
  'communication services': 'XLC',
  communications: 'XLC',
};

export function resolveSectorEtf(sector?: string | null): string | null {
  if (!sector) return null;
  const key = sector.toLowerCase().trim();
  return SECTOR_ETF_MAP[key] ?? null;
}

interface CatalystInput {
  symbol: string;
  name: string;
  sector?: string | null;
  sectorMomentumPct?: number | null;
}

export interface CatalystResult {
  sentiment: CatalystSentiment;
  earningsWithin14Days: boolean;
  earningsDate: string | null;
  headlines: string[];
  flags: string[];
  score: number;
}

async function fetchFinnhubProfile(symbol: string): Promise<{ sector?: string; name?: string } | null> {
  const key = process.env.FINNHUB_API_KEY;
  if (!key) return null;

  try {
    const { data } = await axios.get(`${FINNHUB_BASE}/stock/profile2`, {
      params: { symbol, token: key },
      timeout: 8000,
    });
    if (!data) return null;
    return {
      name: data.name,
      sector: data.finnhubIndustry ?? data.ggroup ?? data.gsector,
    };
  } catch {
    return null;
  }
}

async function fetchFinnhubEarnings(symbol: string): Promise<{ date: string; within14: boolean } | null> {
  const key = process.env.FINNHUB_API_KEY;
  if (!key) return null;

  try {
    const from = new Date().toISOString().slice(0, 10);
    const toDate = new Date();
    toDate.setDate(toDate.getDate() + 21);
    const to = toDate.toISOString().slice(0, 10);

    const { data } = await axios.get(`${FINNHUB_BASE}/calendar/earnings`, {
      params: { from, to, symbol, token: key },
      timeout: 8000,
    });

    const events = data?.earningsCalendar ?? [];
    const next = events.find((e: { symbol?: string; date?: string }) => e.symbol === symbol && e.date);
    if (!next?.date) return null;

    const earningsDate = new Date(next.date);
    const daysAway = Math.ceil((earningsDate.getTime() - Date.now()) / 86400000);
    return { date: next.date, within14: daysAway >= 0 && daysAway <= 14 };
  } catch {
    return null;
  }
}

async function fetchFinnhubNews(symbol: string): Promise<string[]> {
  const key = process.env.FINNHUB_API_KEY;
  if (!key) return [];

  try {
    const to = new Date().toISOString().slice(0, 10);
    const fromDate = new Date();
    fromDate.setDate(fromDate.getDate() - 7);
    const from = fromDate.toISOString().slice(0, 10);

    const { data } = await axios.get(`${FINNHUB_BASE}/company-news`, {
      params: { symbol, from, to, token: key },
      timeout: 8000,
    });

    return (data ?? [])
      .slice(0, 5)
      .map((item: { headline?: string }) => item.headline)
      .filter((h: string | undefined): h is string => Boolean(h));
  } catch {
    return [];
  }
}

function classifyHeadlines(headlines: string[]): CatalystSentiment {
  let bullish = 0;
  let risk = 0;

  for (const headline of headlines) {
    const lower = headline.toLowerCase();
    if (BULLISH_KEYWORDS.some((kw) => lower.includes(kw))) bullish++;
    if (RISK_KEYWORDS.some((kw) => lower.includes(kw))) risk++;
  }

  if (risk > bullish && risk > 0) return 'risk';
  if (bullish > 0) return 'bullish';
  return 'neutral';
}

function scoreCatalyst(
  sentiment: CatalystSentiment,
  earningsWithin14Days: boolean,
  flags: string[]
): number {
  let score = 50;
  if (sentiment === 'bullish') score += 25;
  if (sentiment === 'risk') score -= 25;
  if (flags.some((f) => f.includes('Sector momentum'))) score += 10;
  if (flags.some((f) => f.includes('AI'))) score += 8;
  if (earningsWithin14Days) score -= 10;
  return Math.max(0, Math.min(100, score));
}

export async function analyzeCatalysts(input: CatalystInput): Promise<CatalystResult> {
  const profile = await fetchFinnhubProfile(input.symbol);
  const sector = input.sector ?? profile?.sector ?? null;
  const headlines = await fetchFinnhubNews(input.symbol);
  const earnings = await fetchFinnhubEarnings(input.symbol);

  const flags: string[] = [];
  const sentiment = classifyHeadlines(headlines);

  if (earnings?.within14) {
    flags.push('Earnings within 14 days — elevated volatility expected');
  }

  if (input.sectorMomentumPct != null && input.sectorMomentumPct > 2) {
    flags.push(`Sector momentum positive (+${input.sectorMomentumPct.toFixed(1)}% / 20d)`);
  }

  const combinedText = [...headlines, input.name, input.symbol].join(' ').toLowerCase();
  if (/\bai\b|artificial intelligence|machine learning/.test(combinedText)) {
    flags.push('AI-related narrative detected');
  }
  if (/fda|clinical trial|phase \d/.test(combinedText)) {
    flags.push('FDA / clinical event language detected');
  }
  if (headlines.length >= 3) {
    flags.push('Elevated news flow in past 7 days');
  }

  if (headlines.length === 0 && !earnings) {
    flags.push('Limited catalyst data — rely on technical structure');
  }

  const earningsWithin14Days = earnings?.within14 ?? false;

  return {
    sentiment: earningsWithin14Days && sentiment !== 'bullish' ? 'risk' : sentiment,
    earningsWithin14Days,
    earningsDate: earnings?.date ?? null,
    headlines,
    flags,
    score: scoreCatalyst(
      earningsWithin14Days && sentiment !== 'bullish' ? 'risk' : sentiment,
      earningsWithin14Days,
      flags
    ),
  };
}

export { fetchFinnhubProfile, SECTOR_ETF_MAP };
