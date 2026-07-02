import { DISPLAY_CURRENCY } from './formatEur';

const moneyFormatters = new Map<string, Intl.NumberFormat>();

function getFormatter(currency: string) {
  const key = currency || DISPLAY_CURRENCY;
  if (!moneyFormatters.has(key)) {
    moneyFormatters.set(
      key,
      new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: key,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })
    );
  }
  return moneyFormatters.get(key)!;
}

export function formatMoney(price: number, currency = DISPLAY_CURRENCY): string {
  return getFormatter(currency).format(price);
}

export function formatPlain(price: number | null | undefined): string {
  if (price == null || !Number.isFinite(price)) return '—';
  return price.toFixed(2);
}
