'use client';

import { useMemo, useState } from 'react';
import type { ListingResponse } from '@/lib/apartments-shared';
import { filterAndSortListings } from '../mappers/filterAndSortListings';
import { paginateItems } from '../mappers/paginateItems';
import type { RoomFilter } from '../models/plan.types';

const ITEMS_PER_PAGE = 6;

export function useComplexDetailListings(listings: ListingResponse[]) {
  const [listingFilter, setListingFilter] = useState<RoomFilter>('all');
  const [listingPage, setListingPage] = useState(1);
  const [listingSort, setListingSort] = useState('date');

  const filteredListings = useMemo(
    () => filterAndSortListings(listings, listingFilter, listingSort),
    [listings, listingFilter, listingSort],
  );

  const { items: paginatedListings, totalPages: listingTotalPages } = useMemo(
    () => paginateItems(filteredListings, listingPage, ITEMS_PER_PAGE),
    [filteredListings, listingPage],
  );

  const availableListingRoomTypes = useMemo(
    () =>
      [...new Set(listings.map((l) => l.propertyDetails?.roomCount).filter((r): r is number => r !== undefined && r > 0))].sort(
        (a, b) => a - b,
      ),
    [listings],
  );

  return {
    listingFilter,
    setListingFilter,
    listingPage,
    setListingPage,
    listingSort,
    setListingSort,
    filteredListings,
    paginatedListings,
    listingTotalPages,
    availableListingRoomTypes,
  };
}
