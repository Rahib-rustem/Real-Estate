export interface ValidationHistoryItem {
  id: string;
  listingId: string;
  validationType: 'rule_based' | 'ai_text' | 'ai_image' | 'duplicate_check';
  isValid: boolean;
  severity: 'critical' | 'warning' | null;
  errors: Array<{
    field: string;
    message: string;
    messageAz?: string;
    severity: 'critical' | 'warning';
  }>;
  warnings: Array<{
    field: string;
    message: string;
    messageAz?: string;
    severity: 'warning';
  }>;
  validatedAt: string;
}
