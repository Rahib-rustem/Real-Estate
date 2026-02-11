import type { ListingResponse } from '@/lib/apartments-shared';
import { ListingStatus } from '@/lib/apartments-shared';
import type { CabinetStats } from '../models/types';

export function filterListings(listings: ListingResponse[], statusFilter: string) {
  if (statusFilter === 'all') return listings;
  if (statusFilter === 'payment_pending') return listings.filter((listing) => listing.status === ListingStatus.PAYMENT_PENDING);
  if (statusFilter === 'published') return listings.filter((listing) => listing.status === ListingStatus.PUBLISHED);
  if (statusFilter === 'expired') return listings.filter((listing) => listing.status === ListingStatus.EXPIRED);
  if (statusFilter === 'pending') return listings.filter((listing) => listing.status === ListingStatus.PENDING);
  if (statusFilter === 'rejected') return listings.filter((listing) => listing.status === ListingStatus.REJECTED);
  return listings;
}

export function getListingStats(listings: ListingResponse[]): CabinetStats {
  return {
    total: listings.length,
    published: listings.filter((l) => l.status === ListingStatus.PUBLISHED).length,
    rejected: listings.filter((l) => l.status === ListingStatus.REJECTED).length,
    expired: listings.filter((l) => l.status === ListingStatus.EXPIRED).length,
    pending: listings.filter((l) => l.status === ListingStatus.PENDING).length,
    paymentPending: listings.filter((l) => l.status === ListingStatus.PAYMENT_PENDING).length,
  };
}

export function getPaymentPendingCount(listings: ListingResponse[]) {
  return listings.filter((l) => l.status === ListingStatus.PAYMENT_PENDING).length;
}
