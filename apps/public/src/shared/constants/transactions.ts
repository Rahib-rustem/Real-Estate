export const TRANSACTION_STATUS_LABELS: Record<string, string> = {
  COMPLETED: 'Tamamlandı',
  PENDING: 'Gözləyir',
  FAILED: 'Uğursuz',
  REFUNDED: 'Geri qaytarıldı',
};

export const TRANSACTION_STATUS_COLORS: Record<string, string> = {
  COMPLETED: 'bg-green-100 text-green-800',
  PENDING: 'bg-yellow-100 text-yellow-800',
  FAILED: 'bg-red-100 text-red-800',
  REFUNDED: 'bg-gray-100 text-gray-800',
};
