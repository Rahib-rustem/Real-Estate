export interface Statistics {
  listings: {
    total: number;
    pending: number;
    approved: number;
    published: number;
    rejected: number;
    draft: number;
    byStatus: Array<{ name: string; value: number; color: string }>;
  };
  agencies: {
    total: number;
  };
  users: {
    total: number;
    verified: number;
    unverified: number;
    byVerification: Array<{ name: string; value: number; color: string }>;
  };
  adminUsers: {
    total: number;
    active: number;
    inactive: number;
    byStatus: Array<{ name: string; value: number; color: string }>;
  };
  roles: {
    total: number;
    withPermissions: number;
  };
  auditLogs: {
    recent30Days: number;
    byAction: Array<{ name: string; value: number }>;
  };
  businessApplications?: {
    total: number;
    pending: number;
    approved: number;
    rejected: number;
    byStatus: Array<{ name: string; value: number; color: string }>;
  };
  residentialComplexes?: {
    total: number;
  };
  supportTickets?: {
    total: number;
    open: number;
    inProgress: number;
    resolved: number;
    closed: number;
    byStatus: Array<{ name: string; value: number; color: string }>;
  };
  transactions?: {
    total: number;
    completed: number;
    totalRevenue: number;
  };
  newsletterSubscribers?: {
    total: number;
  };
  packages?: {
    activeSubscriptions: number;
    pendingSubscriptions: number;
  };
  promotions?: {
    active: number;
  };
  trials?: {
    total: number;
    active: number;
    expired: number;
    converted: number;
  };
  locations?: {
    cities: number;
    districts: number;
  };
}

export interface TrendData {
  date: string;
  value: number;
  previousValue?: number;
}

export interface ComparisonData {
  current: number;
  previous: number;
  change: number;
  changePercent: number;
}

export interface AdvancedStatistics {
  listings: {
    trends: TrendData[];
    comparison: ComparisonData;
    popularListings: Array<{ id: string; title: string; views: number; clicks: number }>;
  };
  users: {
    trends: TrendData[];
    comparison: ComparisonData;
    engagement: {
      activeUsers: number;
      newUsers: number;
      returningUsers: number;
    };
  };
  financial: {
    revenue: TrendData[];
    transactions: TrendData[];
    comparison: ComparisonData;
    paymentMethods: Array<{ method: string; count: number; amount: number }>;
  };
}
