import type { WeeklyOpportunityAnalysis } from '../../types/weeklyOpportunity';
import { WEEKLY_SCORE_TIERS } from '../../types/weeklyOpportunity';
import { formatMoney } from '../../utils/formatMoney';
import { formatPlain } from '../../utils/formatMoney';

interface TradeOpportunityPanelProps {
  data: WeeklyOpportunityAnalysis | undefined;
  loading?: boolean;
  error?: boolean;
}

const SCORE_WEIGHTS: { key: keyof WeeklyOpportunityAnalysis['masterScore']['breakdown']; label: string; weight: number }[] = [
  { key: 'momentum', label: 'Momentum', weight: 20 },
  { key: 'trend', label: 'Trend', weight: 20 },
  { key: 'volume', label: 'Volume', weight: 15 },
  { key: 'relativeStrength', label: 'Rel. Strength', weight: 15 },
  { key: 'riskReward', label: 'Risk/Reward', weight: 15 },
  { key: 'catalyst', label: 'Catalyst', weight: 10 },
  { key: 'marketAlignment', label: 'Market', weight: 5 },
];

export function TradeOpportunityPanel({ data, loading, error }: TradeOpportunityPanelProps) {
  if (loading && !data) {
    return <PanelSkeleton />;
  }

  if (error) {
    return (
      <section className="rounded-xl border border-red-900/40 bg-red-950/20 p-6">
        <h2 className="text-lg font-semibold text-red-400">Weekly Trade Opportunity Analysis</h2>
        <p className="mt-2 text-sm text-red-300/80">Unable to load weekly analysis. Retry shortly.</p>
      </section>
    );
  }

  if (!data) return null;

  return (
    <section className="overflow-hidden rounded-xl border border-slate-800 bg-gradient-to-b from-slate-900/80 to-slate-950/90">
      <header className="border-b border-slate-800 bg-slate-900/60 px-5 py-5 sm:px-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-emerald-500/80">
              Swing Horizon · {data.holdingHorizon}
            </p>
            <h2 className="mt-1 text-xl font-bold text-slate-100 sm:text-2xl">
              Weekly Trade Opportunity Analysis
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Technical probability scan · data quality:{' '}
              <span className="capitalize text-slate-400">{data.dataQuality}</span>
            </p>
          </div>
          <MasterScoreRing
            score={data.masterScore.total}
            verdict={data.masterScore.verdict}
            confidence={data.masterScore.confidence}
          />
        </div>
      </header>

      <div className="grid gap-4 p-4 sm:grid-cols-2 sm:p-6 xl:grid-cols-3">
        <FactorCard title="Momentum Analysis" score={data.momentum.score} accent="emerald">
          <div className="grid grid-cols-3 gap-2">
            <PctChip label="5D" value={data.momentum.pct5d} />
            <PctChip label="10D" value={data.momentum.pct10d} />
            <PctChip label="20D" value={data.momentum.pct20d} />
          </div>
          {data.momentum.rsi14 != null && (
            <MetricRow label="RSI (14)" value={data.momentum.rsi14.toFixed(1)} />
          )}
          <StatusBadge label={data.momentum.label} tone={momentumTone(data.momentum.label)} />
          <Sparkline values={data.momentum.sparkline} />
        </FactorCard>

        <FactorCard title="Trend Analysis" score={data.trend.score} accent="sky">
          <MaRow label="20 MA" relation={data.trend.priceVsMa20} value={data.trend.ma20} currency={data.currency} />
          <MaRow label="50 MA" relation={data.trend.priceVsMa50} value={data.trend.ma50} currency={data.currency} />
          <MaRow label="200 MA" relation={data.trend.priceVsMa200} value={data.trend.ma200} currency={data.currency} />
          <StatusBadge label={data.trend.label} tone={trendTone(data.trend.label)} />
        </FactorCard>

        <FactorCard title="Volume Confirmation" score={data.volume.score} accent="violet">
          <MetricRow label="Current" value={formatVolume(data.volume.current)} />
          <MetricRow
            label="Avg 20D"
            value={data.volume.avg20d != null ? formatVolume(data.volume.avg20d) : '—'}
          />
          <MetricRow
            label="Relative Vol"
            value={data.volume.relativeVolume != null ? `${data.volume.relativeVolume.toFixed(2)}x` : '—'}
            highlight={data.volume.relativeVolume != null && data.volume.relativeVolume >= 1.5}
          />
          <StatusBadge label={data.volume.label} tone={volumeTone(data.volume.label)} />
        </FactorCard>

        <FactorCard title="Support & Resistance" score={data.supportResistance.score} accent="amber">
          <MetricRow
            label="Support"
            value={
              data.supportResistance.nearestSupport != null
                ? formatMoney(data.supportResistance.nearestSupport, data.currency)
                : '—'
            }
          />
          <MetricRow
            label="Resistance"
            value={
              data.supportResistance.nearestResistance != null
                ? formatMoney(data.supportResistance.nearestResistance, data.currency)
                : '—'
            }
          />
          <MetricRow
            label="To support"
            value={fmtPct(data.supportResistance.distanceToSupportPct)}
          />
          <MetricRow
            label="To resistance"
            value={fmtPct(data.supportResistance.distanceToResistancePct)}
          />
          <div className="flex flex-wrap gap-2">
            <Tag label={data.supportResistance.tag} />
            <Tag label={`Breakout: ${data.supportResistance.breakoutPotential}`} muted />
          </div>
        </FactorCard>

        <FactorCard title="Relative Strength vs Market" score={data.relativeStrength.score} accent="cyan">
          <MetricRow label="vs S&P 5D" value={fmtOutperform(data.relativeStrength.vsSpy5d)} />
          <MetricRow label="vs S&P 20D" value={fmtOutperform(data.relativeStrength.vsSpy20d)} />
          <MetricRow label="vs Nasdaq 20D" value={fmtOutperform(data.relativeStrength.vsNasdaq20d)} />
          <MetricRow
            label={data.relativeStrength.sectorEtf ? `vs ${data.relativeStrength.sectorEtf} 20D` : 'vs Sector 20D'}
            value={fmtOutperform(data.relativeStrength.vsSector20d)}
          />
          <StatusBadge label={data.relativeStrength.label} tone={rsTone(data.relativeStrength.label)} />
        </FactorCard>

        <FactorCard title="Volatility Analysis" score={data.volatility.score} accent="orange">
          <MetricRow
            label="ATR (14)"
            value={data.volatility.atr14 != null ? formatPlain(data.volatility.atr14) : '—'}
          />
          <MetricRow
            label="ATR %"
            value={data.volatility.atrPct != null ? `${data.volatility.atrPct.toFixed(2)}%` : '—'}
          />
          <MetricRow
            label="Est. weekly range"
            value={
              data.volatility.expectedWeeklyMovePct != null
                ? `±${data.volatility.expectedWeeklyMovePct.toFixed(1)}%`
                : '—'
            }
          />
          <StatusBadge label={data.volatility.label} tone={volTone(data.volatility.label)} />
        </FactorCard>

        <FactorCard title="Risk / Reward Setup" score={data.riskReward.score} accent="rose" className="sm:col-span-2 xl:col-span-1">
          <MetricRow label="Entry" value={formatMoney(data.riskReward.entry, data.currency)} />
          <MetricRow
            label="Stop"
            value={data.riskReward.stopLoss != null ? formatMoney(data.riskReward.stopLoss, data.currency) : '—'}
            danger
          />
          <MetricRow
            label="Target"
            value={data.riskReward.target != null ? formatMoney(data.riskReward.target, data.currency) : '—'}
            success
          />
          <div className="grid grid-cols-3 gap-2 text-center">
            <MiniStat label="Risk" value={fmtPct(data.riskReward.riskPct)} />
            <MiniStat label="Reward" value={fmtPct(data.riskReward.rewardPct)} />
            <MiniStat
              label="R:R"
              value={data.riskReward.ratio != null ? `${data.riskReward.ratio.toFixed(1)}:1` : '—'}
            />
          </div>
          <RrStatus status={data.riskReward.status} />
        </FactorCard>

        <FactorCard title="Catalyst Detection" score={data.catalyst.score} accent="fuchsia">
          <StatusBadge
            label={
              data.catalyst.sentiment === 'bullish'
                ? 'Bullish catalyst'
                : data.catalyst.sentiment === 'risk'
                  ? 'Risk catalyst'
                  : 'Neutral catalyst'
            }
            tone={data.catalyst.sentiment === 'bullish' ? 'green' : data.catalyst.sentiment === 'risk' ? 'red' : 'yellow'}
          />
          {data.catalyst.earningsWithin14Days && (
            <p className="rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-300">
              High volatility expected — earnings
              {data.catalyst.earningsDate ? ` on ${data.catalyst.earningsDate}` : ' within 14 days'}
            </p>
          )}
          <ul className="space-y-1.5">
            {data.catalyst.flags.slice(0, 4).map((flag) => (
              <li key={flag} className="text-xs text-slate-400">
                · {flag}
              </li>
            ))}
          </ul>
          {data.catalyst.headlines.length > 0 && (
            <div className="mt-2 border-t border-slate-800 pt-2">
              <p className="mb-1 text-[10px] uppercase tracking-wide text-slate-600">Recent headlines</p>
              {data.catalyst.headlines.slice(0, 2).map((h) => (
                <p key={h} className="line-clamp-2 text-xs text-slate-500">
                  {h}
                </p>
              ))}
            </div>
          )}
        </FactorCard>

        <FactorCard title="Market Condition Alignment" score={data.marketAlignment.score} accent="slate">
          <MetricRow
            label="S&P 500"
            value={data.marketAlignment.spyAboveMa20 == null ? '—' : data.marketAlignment.spyAboveMa20 ? 'Above 20MA' : 'Below 20MA'}
          />
          <MetricRow
            label="Sector"
            value={
              data.marketAlignment.sectorTrendingUp == null
                ? '—'
                : data.marketAlignment.sectorTrendingUp
                  ? 'Trending up'
                  : 'Weak'
            }
          />
          <MetricRow
            label="VIX"
            value={
              data.marketAlignment.vixLevel != null
                ? `${data.marketAlignment.vixLevel.toFixed(1)} (${data.marketAlignment.vixCondition})`
                : '—'
            }
          />
          <p className="text-sm text-slate-300">{data.marketAlignment.label}</p>
        </FactorCard>
      </div>

      <div className="border-t border-slate-800 px-4 py-5 sm:px-6">
        <h3 className="text-xs font-medium uppercase tracking-widest text-slate-500">
          Master Trade Score Breakdown
        </h3>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {SCORE_WEIGHTS.map(({ key, label, weight }) => (
            <ScoreBar
              key={key}
              label={label}
              weight={weight}
              value={data.masterScore.breakdown[key]}
            />
          ))}
        </div>
      </div>

      <footer className="border-t border-slate-800 bg-slate-950/50 px-4 py-5 sm:px-6">
        <h3 className="text-xs font-medium uppercase tracking-widest text-slate-500">Analysis Summary</h3>
        <p className="mt-3 text-sm leading-relaxed text-slate-300">{data.summary}</p>
        <p className="mt-3 text-[10px] text-slate-600">
          Probability-focused technical analysis only. Not financial advice. Past structure does not guarantee future
          results.
        </p>
      </footer>
    </section>
  );
}

function PanelSkeleton() {
  return (
    <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-6">
      <div className="h-6 w-64 animate-pulse rounded bg-slate-800" />
      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-48 animate-pulse rounded-lg bg-slate-800/60" />
        ))}
      </div>
    </section>
  );
}

function MasterScoreRing({
  score,
  verdict,
  confidence,
}: {
  score: number;
  verdict: string;
  confidence: number;
}) {
  const color =
    score >= WEEKLY_SCORE_TIERS.elite
      ? '#34d399'
      : score >= WEEKLY_SCORE_TIERS.high
        ? '#38bdf8'
        : score >= WEEKLY_SCORE_TIERS.watchlist
          ? '#fbbf24'
          : '#f87171';
  const circumference = 2 * Math.PI * 42;
  const offset = circumference - (score / 100) * circumference;

  return (
    <div className="flex items-center gap-4">
      <div className="relative h-24 w-24 shrink-0">
        <svg className="h-full w-full -rotate-90" viewBox="0 0 100 100">
          <circle cx="50" cy="50" r="42" fill="none" stroke="#1e293b" strokeWidth="8" />
          <circle
            cx="50"
            cy="50"
            r="42"
            fill="none"
            stroke={color}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-bold tabular-nums text-slate-100">{score}</span>
          <span className="text-[10px] uppercase text-slate-500">/ 100</span>
        </div>
      </div>
      <div className="min-w-0">
        <p className="text-sm font-semibold text-slate-200">{verdict}</p>
        <p className="mt-1 text-xs text-slate-500">Confidence {confidence}%</p>
        <div className="mt-2 h-1.5 w-32 overflow-hidden rounded-full bg-slate-800">
          <div className="h-full rounded-full bg-emerald-500" style={{ width: `${confidence}%` }} />
        </div>
      </div>
    </div>
  );
}

function FactorCard({
  title,
  score,
  accent,
  children,
  className = '',
}: {
  title: string;
  score: number;
  accent: string;
  children: React.ReactNode;
  className?: string;
}) {
  const borderColors: Record<string, string> = {
    emerald: 'border-emerald-500/20',
    sky: 'border-sky-500/20',
    violet: 'border-violet-500/20',
    amber: 'border-amber-500/20',
    cyan: 'border-cyan-500/20',
    orange: 'border-orange-500/20',
    rose: 'border-rose-500/20',
    fuchsia: 'border-fuchsia-500/20',
    slate: 'border-slate-700',
  };

  return (
    <article
      className={`flex flex-col gap-3 rounded-lg border bg-slate-900/50 p-4 ${borderColors[accent] ?? borderColors.slate} ${className}`}
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-slate-200">{title}</h3>
        <span className="rounded-md bg-slate-800 px-2 py-0.5 text-xs font-bold tabular-nums text-slate-300">
          {score}
        </span>
      </div>
      {children}
    </article>
  );
}

function ScoreBar({ label, weight, value }: { label: string; weight: number; value: number }) {
  const color = value >= 80 ? 'bg-emerald-500' : value >= 55 ? 'bg-amber-500' : 'bg-red-500';
  return (
    <div>
      <div className="mb-1 flex justify-between text-xs">
        <span className="text-slate-400">
          {label} <span className="text-slate-600">({weight}%)</span>
        </span>
        <span className="tabular-nums text-slate-300">{value}</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-slate-800">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

function MetricRow({
  label,
  value,
  highlight,
  danger,
  success,
}: {
  label: string;
  value: string;
  highlight?: boolean;
  danger?: boolean;
  success?: boolean;
}) {
  const valueColor = danger
    ? 'text-red-400'
    : success
      ? 'text-emerald-400'
      : highlight
        ? 'text-amber-300'
        : 'text-slate-200';

  return (
    <div className="flex justify-between gap-3 text-sm">
      <span className="text-slate-500">{label}</span>
      <span className={`font-medium tabular-nums ${valueColor}`}>{value}</span>
    </div>
  );
}

function PctChip({ label, value }: { label: string; value: number | null }) {
  const color =
    value == null ? 'text-slate-500' : value > 0 ? 'text-emerald-400' : value < 0 ? 'text-red-400' : 'text-slate-400';
  return (
    <div className="rounded-md bg-slate-950/60 px-2 py-2 text-center">
      <p className="text-[10px] uppercase text-slate-600">{label}</p>
      <p className={`text-sm font-semibold tabular-nums ${color}`}>
        {value != null ? `${value >= 0 ? '+' : ''}${value.toFixed(1)}%` : '—'}
      </p>
    </div>
  );
}

function MaRow({
  label,
  relation,
  value,
  currency,
}: {
  label: string;
  relation: 'above' | 'below' | 'unknown';
  value: number | null;
  currency: string;
}) {
  const relLabel =
    relation === 'above' ? 'Above' : relation === 'below' ? 'Below' : '—';
  const relColor =
    relation === 'above' ? 'text-emerald-400' : relation === 'below' ? 'text-red-400' : 'text-slate-500';

  return (
    <div className="flex justify-between gap-3 text-sm">
      <span className="text-slate-500">{label}</span>
      <span className="text-right">
        <span className="font-medium tabular-nums text-slate-300">
          {value != null ? formatMoney(value, currency) : '—'}
        </span>
        <span className={`ml-2 text-xs ${relColor}`}>{relLabel}</span>
      </span>
    </div>
  );
}

function StatusBadge({ label, tone }: { label: string; tone: 'green' | 'yellow' | 'red' | 'neutral' }) {
  const styles = {
    green: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400',
    yellow: 'border-amber-500/40 bg-amber-500/10 text-amber-400',
    red: 'border-red-500/40 bg-red-500/10 text-red-400',
    neutral: 'border-slate-600 bg-slate-800 text-slate-400',
  };
  return (
    <span className={`inline-flex rounded-md border px-2.5 py-1 text-xs font-semibold ${styles[tone]}`}>
      {label}
    </span>
  );
}

function Tag({ label, muted }: { label: string; muted?: boolean }) {
  return (
    <span
      className={`rounded-full px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-wide ${
        muted ? 'bg-slate-800 text-slate-500' : 'bg-sky-500/15 text-sky-300'
      }`}
    >
      {label}
    </span>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md bg-slate-950/50 px-2 py-2">
      <p className="text-[10px] uppercase text-slate-600">{label}</p>
      <p className="text-sm font-semibold tabular-nums text-slate-200">{value}</p>
    </div>
  );
}

function RrStatus({ status }: { status: 'excellent' | 'good' | 'marginal' | 'poor' }) {
  const map = {
    excellent: { label: 'Excellent R:R (≥3:1)', tone: 'green' as const },
    good: { label: 'Good R:R (≥2:1)', tone: 'green' as const },
    marginal: { label: 'Marginal R:R', tone: 'yellow' as const },
    poor: { label: 'Poor R:R (<1.5:1)', tone: 'red' as const },
  };
  const { label, tone } = map[status];
  return <StatusBadge label={label} tone={tone} />;
}

function Sparkline({ values }: { values: number[] }) {
  if (values.length < 2) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const w = 120;
  const h = 32;
  const points = values
    .map((v, i) => {
      const x = (i / (values.length - 1)) * w;
      const y = h - ((v - min) / range) * h;
      return `${x},${y}`;
    })
    .join(' ');

  const last = values[values.length - 1];
  const stroke = last >= 0 ? '#34d399' : '#f87171';

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="mt-1 h-8 w-full opacity-80" preserveAspectRatio="none">
      <polyline fill="none" stroke={stroke} strokeWidth="2" points={points} />
    </svg>
  );
}

function formatVolume(vol: number): string {
  if (vol >= 1_000_000) return `${(vol / 1_000_000).toFixed(1)}M`;
  if (vol >= 1_000) return `${(vol / 1_000).toFixed(1)}K`;
  return vol.toLocaleString();
}

function fmtPct(value: number | null): string {
  if (value == null) return '—';
  return `${value.toFixed(1)}%`;
}

function fmtOutperform(value: number | null): string {
  if (value == null) return '—';
  return `${value >= 0 ? '+' : ''}${value.toFixed(1)}%`;
}

function momentumTone(label: string): 'green' | 'yellow' | 'red' | 'neutral' {
  if (label.includes('Strong Bullish') || label === 'Bullish') return 'green';
  if (label === 'Bearish' || label === 'Weak') return 'red';
  return 'neutral';
}

function trendTone(label: string): 'green' | 'yellow' | 'red' | 'neutral' {
  if (label.includes('Uptrend')) return 'green';
  if (label.includes('Downtrend')) return 'red';
  return 'neutral';
}

function volumeTone(label: string): 'green' | 'yellow' | 'red' | 'neutral' {
  if (label.includes('High') || label.includes('Institutional')) return 'green';
  if (label === 'Weak Volume') return 'red';
  return 'neutral';
}

function rsTone(label: string): 'green' | 'yellow' | 'red' | 'neutral' {
  if (label === 'Market Leader' || label === 'Strong') return 'green';
  if (label === 'Weak') return 'red';
  return 'neutral';
}

function volTone(label: string): 'green' | 'yellow' | 'red' | 'neutral' {
  if (label === 'Tradable volatility') return 'green';
  if (label === 'High risk volatility') return 'red';
  return 'yellow';
}
