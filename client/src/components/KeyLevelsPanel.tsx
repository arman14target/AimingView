import type { KeyLevels } from '../types';
import { formatPlain } from '../utils/formatMoney';

interface KeyLevelsPanelProps {
  levels: KeyLevels;
  currentPrice: number;
}

function formatLevel(price: number) {
  return formatPlain(price);
}

export function KeyLevelsPanel({ levels, currentPrice }: KeyLevelsPanelProps) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
      <h3 className="text-sm font-medium uppercase tracking-wide text-slate-400">Key Levels</h3>

      <div className="mt-4 space-y-4">
        <LevelGroup
          title="Resistance"
          levels={levels.resistance}
          color="text-red-400"
          currentPrice={currentPrice}
        />
        <div className="border-t border-slate-800 pt-3">
          <p className="text-xs text-slate-500">Current</p>
          <p className="text-lg font-semibold text-slate-100">{formatLevel(currentPrice)}</p>
        </div>
        <LevelGroup
          title="Support"
          levels={[...levels.support].reverse()}
          color="text-emerald-400"
          currentPrice={currentPrice}
        />
      </div>

      {levels.breakoutZones.length > 0 && (
        <div className="mt-5 border-t border-slate-800 pt-4">
          <p className="text-xs uppercase tracking-wide text-slate-500">Breakout Zones</p>
          <ul className="mt-2 space-y-1">
            {levels.breakoutZones.map((zone) => (
              <li key={`${zone.direction}-${zone.price}`} className="text-sm text-slate-300">
                {zone.direction === 'up' ? '↑' : '↓'} {formatLevel(zone.price)}{' '}
                <span className="text-slate-500">
                  ({zone.direction === 'up' ? 'break above' : 'break below'})
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function LevelGroup({
  title,
  levels,
  color,
  currentPrice,
}: {
  title: string;
  levels: number[];
  color: string;
  currentPrice: number;
}) {
  if (levels.length === 0) {
    return (
      <div>
        <p className="text-xs uppercase tracking-wide text-slate-500">{title}</p>
        <p className="mt-1 text-sm text-slate-600">No levels detected</p>
      </div>
    );
  }

  return (
    <div>
      <p className="text-xs uppercase tracking-wide text-slate-500">{title}</p>
      <ul className="mt-2 space-y-1">
        {levels.slice(0, 4).map((level) => {
          const dist = ((level - currentPrice) / currentPrice) * 100;
          return (
            <li key={level} className="flex justify-between text-sm">
              <span className={`font-medium ${color}`}>{formatLevel(level)}</span>
              <span className="text-slate-500">
                {dist > 0 ? '+' : ''}
                {dist.toFixed(1)}%
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
