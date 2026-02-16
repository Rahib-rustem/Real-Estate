export function formatAzDateTime(value: string) {
  return new Date(value).toLocaleString('az-AZ', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function normalizeAmount(amount: number | string): number {
  if (typeof amount === 'number') return amount;
  const parsed = parseFloat(amount);
  return Number.isFinite(parsed) ? parsed : 0;
}
