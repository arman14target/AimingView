/** Risk/reward helpers for trade setup display. */
export function formatRiskReward(ratio: number | null): string {
  if (ratio == null) return '—';
  return `${ratio.toFixed(2)}:1`;
}

export function isRiskRewardValid(ratio: number | null, min = 2): boolean {
  return ratio != null && ratio >= min;
}

export function projectedTarget(entry: number, stop: number, multiplier = 2): number {
  const risk = Math.abs(entry - stop);
  return entry > stop ? entry + risk * multiplier : entry - risk * multiplier;
}
