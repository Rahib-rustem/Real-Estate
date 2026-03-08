export { formatDateOnly as formatAzDateOnly } from '../../../shared/utils/date';

export function normalizeAmount(amount: number | string): number {
  if (typeof amount === 'number') return amount;
  const parsed = parseFloat(amount);
  return Number.isFinite(parsed) ? parsed : 0;
}
