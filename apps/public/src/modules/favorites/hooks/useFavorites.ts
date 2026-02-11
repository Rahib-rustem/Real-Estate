// Simple favorites hook using localStorage
'use client';

import { useEffect, useState } from 'react';
import { ListingResponse } from '@/lib/apartments-shared';

const STORAGE_KEY = 'favorite_listings';

export function useFavorites() {
  const [favorites, setFavorites] = useState<ListingResponse[]>([]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      try {
        setFavorites(JSON.parse(raw));
      } catch {
        setFavorites([]);
      }
    }
  }, []);

  const save = (items: ListingResponse[]) => {
    setFavorites(items);
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    }
  };

  const isFavorite = (id: string) => favorites.some((f) => f.id === id);

  const toggleFavorite = (listing: ListingResponse) => {
    if (isFavorite(listing.id)) {
      save(favorites.filter((f) => f.id !== listing.id));
    } else {
      // store lightweight snapshot
      const snapshot: ListingResponse = {
        ...listing,
        media: listing.media || [],
      };
      save([...favorites, snapshot]);
    }
  };

  return { favorites, isFavorite, toggleFavorite };
}

