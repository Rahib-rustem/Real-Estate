

export interface NewsletterSubscriber {
  id: string;
  email: string;
  isActive: boolean;
  isVerified: boolean;
  subscriptionSource?: string;
  createdAt: string;
  updatedAt: string;
  unsubscribedAt?: string;
  verifiedAt?: string;
}

export interface NewsletterStats {
  total: number;
  active: number;
  verified: number;
  unsubscribed: number;
}
