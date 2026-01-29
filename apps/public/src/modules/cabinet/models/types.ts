export interface CabinetStats {
  total: number;
  published: number;
  rejected: number;
  expired: number;
  pending: number;
  paymentPending?: number;
}
