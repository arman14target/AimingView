import type { TradeDirection } from '../types';

type Direction = TradeDirection | 'LONG' | 'SHORT' | 'NONE';

interface DirectionBadgeProps {
  direction: Direction;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const STYLES = {
  long: 'border-emerald-500/50 bg-emerald-500/15 text-emerald-400',
  short: 'border-red-500/50 bg-red-500/15 text-red-400',
  none: 'border-slate-700 bg-slate-800 text-slate-500',
} as const;

const SIZES = {
  sm: 'text-xs px-2.5 py-0.5',
  md: 'text-sm px-3 py-1',
  lg: 'text-base px-4 py-1.5',
} as const;

function normalize(direction: Direction): 'long' | 'short' | 'none' {
  const d = direction.toString().toLowerCase();
  if (d === 'long') return 'long';
  if (d === 'short') return 'short';
  return 'none';
}

function label(direction: Direction): string {
  const d = direction.toString().toUpperCase();
  if (d === 'LONG') return 'LONG';
  if (d === 'SHORT') return 'SHORT';
  return 'NO TRADE';
}

export function DirectionBadge({ direction, size = 'md', className = '' }: DirectionBadgeProps) {
  const key = normalize(direction);

  return (
    <span
      className={`inline-flex items-center rounded-md border font-bold uppercase tracking-widest ${STYLES[key]} ${SIZES[size]} ${className}`}
    >
      {label(direction)}
    </span>
  );
}
