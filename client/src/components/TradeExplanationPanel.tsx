import type { TradeExplanation } from '../services/tradeExplanation';

interface TradeExplanationPanelProps {
  explanation: TradeExplanation;
}

export function TradeExplanationPanel({ explanation }: TradeExplanationPanelProps) {
  const isValid = explanation.verdict === 'valid';

  return (
    <div
      className={`rounded-xl border p-5 ${
        isValid
          ? 'border-emerald-500/30 bg-emerald-500/5'
          : 'border-red-500/20 bg-red-500/5'
      }`}
    >
      <div className="flex flex-wrap items-center gap-3">
        <h3 className="text-sm font-medium uppercase tracking-wide text-slate-300">
          AI Analysis
        </h3>
        <span
          className={`rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${
            isValid
              ? 'bg-emerald-500/20 text-emerald-400'
              : 'bg-red-500/15 text-red-400'
          }`}
        >
          {isValid ? 'Trade Valid' : 'No Trade'}
        </span>
      </div>

      <h4 className="mt-3 text-lg font-semibold text-slate-100">{explanation.headline}</h4>
      <p className="mt-2 text-sm leading-relaxed text-slate-400">{explanation.summary}</p>

      {explanation.strengths.length > 0 && (
        <Section title="What checks out" items={explanation.strengths} tone="positive" />
      )}

      {explanation.weaknesses.length > 0 && (
        <Section title="What blocks this trade" items={explanation.weaknesses} tone="negative" />
      )}

      <Section title="Score breakdown" items={explanation.scoreInsights} tone="neutral" />
    </div>
  );
}

function Section({
  title,
  items,
  tone,
}: {
  title: string;
  items: string[];
  tone: 'positive' | 'negative' | 'neutral';
}) {
  const bulletColor =
    tone === 'positive'
      ? 'bg-emerald-400'
      : tone === 'negative'
        ? 'bg-red-400'
        : 'bg-slate-500';

  return (
    <div className="mt-5 border-t border-slate-800/80 pt-4">
      <p className="mb-3 text-xs font-medium uppercase tracking-wide text-slate-500">{title}</p>
      <ul className="space-y-2.5">
        {items.map((item) => (
          <li key={item} className="flex gap-3 text-sm leading-relaxed text-slate-300">
            <span className={`mt-2 h-1.5 w-1.5 shrink-0 rounded-full ${bulletColor}`} />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
