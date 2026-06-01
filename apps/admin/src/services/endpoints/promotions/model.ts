export interface PromotionWithListing {
  id: string;
  listingId: string;
  type: 'highlight' | 'featured' | 'top_placement';
  startAt: string;
  endAt: string;
  status: 'active' | 'expired' | 'inactive' | 'scheduled';
  paymentRef?: string;
  meta?: { budget?: number; impressions?: number; clicks?: number };
  listing?: Record<string, unknown>;
}

export interface PromotionAnalytics {
  totalPromotions: number;
  activePromotions: number;
  expiredPromotions: number;
  totalRevenue: number;
  byType: Record<string, { count: number; revenue: number }>;
  renewalRate: number;
}

export interface PromotionPricing {
  type: string;
  price: number;
  durationDays: number;
  name: string;
  nameAz: string;
  nameRu?: string;
  description: string;
  descriptionAz: string;
  descriptionRu?: string;
}

export interface PromotionRefund {
  id: string;
  promotionId: string;
  amount: number;
  reason: string;
  status: 'pending' | 'completed' | 'failed';
  createdAt: string;
  completedAt?: string;
  promotion?: Record<string, unknown>;
  admin?: Record<string, unknown>;
}
