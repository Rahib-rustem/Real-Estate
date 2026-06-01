

// Domain types colocated with this RTK slice
export interface TrialEntity {
  id: string;
  type: 'agency' | 'residential_complex';
  name: string;
  trialStatus: 'not_started' | 'active' | 'expired' | 'converted';
  trialStartAt: string | null;
  trialEndAt: string | null;
  daysRemaining: number | null;
  trialListingQuota: number;
  usedListings: number;
  hasActivePackage: boolean;
}

export interface TrialStats {
  totalTrials: number;
  activeTrials: number;
  expiredTrials: number;
  convertedTrials: number;
  notStartedTrials: number;
  conversionRate: number;
  avgTrialDuration: number;
  expiringIn3Days: number;
}
