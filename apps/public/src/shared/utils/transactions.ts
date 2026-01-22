import { TRANSACTION_STATUS_COLORS, TRANSACTION_STATUS_LABELS } from '../constants/transactions';

export function getTransactionStatusBadgeProps(status: string) {
  return {
    text: TRANSACTION_STATUS_LABELS[status] || status,
    color: TRANSACTION_STATUS_COLORS[status] || 'bg-gray-100 text-gray-800',
  };
}
