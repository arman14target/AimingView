export const WEEKLY_SCORE_TIERS = {
  elite: 80,
  high: 70,
  watchlist: 55,
} as const;

export type MomentumLabel =
  | 'Strong Bullish'
  | 'Bullish'
  | 'Neutral'
  | 'Weak'
  | 'Bearish';

export type TrendLabel =
  | 'Strong Uptrend'
  | 'Uptrend'
  | 'Sideways'
  | 'Downtrend'
  | 'Strong Downtrend';

export type VolumeActivityLabel =
  | 'High Volume Breakout'
  | 'Institutional Activity Likely'
  | 'Normal Activity'
  | 'Weak Volume';

export type SupportResistanceTag =
  | 'Near breakout'
  | 'Testing support'
  | 'Resistance rejection'
  | 'Range bound'
  | 'Breakout in progress';

export type RelativeStrengthLabel = 'Market Leader' | 'Strong' | 'Neutral' | 'Weak';

export type VolatilityLabel = 'Low volatility' | 'Tradable volatility' | 'High risk volatility';

export type RiskRewardStatus = 'excellent' | 'good' | 'marginal' | 'poor';

export type CatalystSentiment = 'bullish' | 'neutral' | 'risk';

export type MasterVerdict =
  | 'Elite Weekly Setup'
  | 'High Potential'
  | 'Watchlist'
  | 'Weak Setup';

export interface WeeklyOpportunityAnalysis {
  symbol: string;
  name: string;
  price: number;
  currency: string;
  generatedAt: string;
  holdingHorizon: string;
  dataQuality: 'full' | 'partial' | 'limited';
  momentum: {
    pct5d: number | null;
    pct10d: number | null;
    pct20d: number | null;
    rsi14: number | null;
    label: MomentumLabel;
    score: number;
    sparkline: number[];
  };
  trend: {
    ma20: number | null;
    ma50: number | null;
    ma200: number | null;
    priceVsMa20: 'above' | 'below' | 'unknown';
    priceVsMa50: 'above' | 'below' | 'unknown';
    priceVsMa200: 'above' | 'below' | 'unknown';
    label: TrendLabel;
    score: number;
  };
  volume: {
    current: number;
    avg20d: number | null;
    relativeVolume: number | null;
    label: VolumeActivityLabel;
    score: number;
  };
  supportResistance: {
    nearestSupport: number | null;
    nearestResistance: number | null;
    distanceToSupportPct: number | null;
    distanceToResistancePct: number | null;
    breakoutPotential: 'high' | 'moderate' | 'low';
    tag: SupportResistanceTag;
    score: number;
  };
  relativeStrength: {
    vsSpy5d: number | null;
    vsSpy20d: number | null;
    vsNasdaq20d: number | null;
    vsSector20d: number | null;
    sectorEtf: string | null;
    label: RelativeStrengthLabel;
    score: number;
  };
  volatility: {
    atr14: number | null;
    atrPct: number | null;
    expectedWeeklyMovePct: number | null;
    label: VolatilityLabel;
    score: number;
  };
  riskReward: {
    entry: number;
    stopLoss: number | null;
    target: number | null;
    riskPct: number | null;
    rewardPct: number | null;
    ratio: number | null;
    status: RiskRewardStatus;
    score: number;
  };
  catalyst: {
    sentiment: CatalystSentiment;
    earningsWithin14Days: boolean;
    earningsDate: string | null;
    headlines: string[];
    flags: string[];
    score: number;
  };
  marketAlignment: {
    spyAboveMa20: boolean | null;
    sectorTrendingUp: boolean | null;
    vixLevel: number | null;
    vixCondition: 'low' | 'elevated' | 'high' | 'unknown';
    label: string;
    score: number;
  };
  masterScore: {
    total: number;
    verdict: MasterVerdict;
    confidence: number;
    breakdown: {
      momentum: number;
      trend: number;
      volume: number;
      relativeStrength: number;
      riskReward: number;
      catalyst: number;
      marketAlignment: number;
    };
  };
  summary: string;
}

export interface WeeklyRankedStockRow {
  rank: number;
  symbol: string;
  name: string;
  price: number;
  changePercent: number;
  volume: number;
  currency: string;
  isin?: string;
  eurSymbol?: string;
  weeklyScore: number;
  verdict: MasterVerdict;
  confidence: number;
  momentumLabel: MomentumLabel;
  trendLabel: TrendLabel;
  relativeStrengthLabel: RelativeStrengthLabel;
  riskRewardStatus: RiskRewardStatus;
}

export interface WeeklyRankingProgress {
  done: number;
  total: number;
  startedAt: string;
}

export interface WeeklyTop300Result {
  rows: WeeklyRankedStockRow[];
  computing: boolean;
  progress?: WeeklyRankingProgress;
}
