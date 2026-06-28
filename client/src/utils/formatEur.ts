export const DISPLAY_CURRENCY = 'EUR';

const eurFormatter = new Intl.NumberFormat('de-DE', {
  style: 'currency',
  currency: DISPLAY_CURRENCY,
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatEur(price: number): string {
  return eurFormatter.format(price);
}

export function formatEurPlain(price: number): string {
  return price.toFixed(2);
}
