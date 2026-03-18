'use client';

import Link from 'next/link';
import Image from 'next/image';
import { ListingCard as SharedListingCard } from '@apartments/ui';
import { Button } from '@/design-system';
import { formatPrice } from '@apartments/shared';
import { ListingResponse } from '@/lib/apartments-shared';
import { useI18n } from '@/shared/contexts/I18nContext';
import { useFavorites } from '@/shared/hooks/favorites';
import { recordPromotionImpression, recordPromotionClick } from '@/shared/libs/api';

interface ListingCardProps {
  listing: ListingResponse;
}

export function ListingCard({ listing }: ListingCardProps) {
  const { t } = useI18n();
  const { isFavorite, toggleFavorite } = useFavorites();
  const favorite = isFavorite(listing.id);

  const formatDate = (date: Date) => {
    const now = new Date();
    const listingDate = new Date(date);
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const listingDay = new Date(listingDate.getFullYear(), listingDate.getMonth(), listingDate.getDate());

    if (listingDay.getTime() === today.getTime()) {
      const hours = listingDate.getHours().toString().padStart(2, '0');
      const minutes = listingDate.getMinutes().toString().padStart(2, '0');
      return `bugün ${hours}:${minutes}`;
    } else {
      const months = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avqust', 'sentyabr', 'oktyabr', 'noyabr', 'dekabr'];
      const day = listingDate.getDate();
      const month = months[listingDate.getMonth()];
      return `${day} ${month}`;
    }
  };

  return (
    <SharedListingCard
      listing={listing}
      href={`/listings/${listing.id}`}
      labels={{
        complex: t('listingCard.complex'),
        agency: t('listingCard.agency'),
        addToFavorites: t('listingCard.addToFavorites'),
        rejected: t('listingCard.rejected'),
        rentalMonth: t('listings.rentalMonth'),
        daily: t('listings.daily'),
        roomsSuffix: t('listingCard.roomsSuffix'),
        areaSuffix: t('listingCard.areaSuffix'),
        floorSuffix: t('listingCard.floorSuffix'),
      }}
      isFavorite={favorite}
      onFavoriteClick={() => toggleFavorite(listing)}
      onPromotionImpression={(ids) => ids.forEach((id) => recordPromotionImpression(id))}
      onPromotionClick={() =>
        (listing.promotions || [])
          .filter((p) => p.id)
          .forEach((p) => recordPromotionClick(p.id!))
      }
      formatPrice={formatPrice}
      formatDate={formatDate}
      renderFavoriteButton={({ onClick, isFavorite, ariaLabel }) => (
        <Button
          variant="ghost"
          size="sm"
          onClick={onClick}
          aria-label={ariaLabel}
          className={`p-1.5 sm:p-2 rounded-full bg-white/90 hover:bg-white shadow min-w-0 h-auto ${isFavorite ? 'text-error-400 sm:text-error-600' : 'text-gray-400 sm:text-gray-700'}`}
        >
          <svg
            className="w-4 h-4 sm:w-5 sm:h-5"
            fill={isFavorite ? 'currentColor' : 'none'}
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4.318 6.318a4.5 4.5 0 016.364 0L12 7.636l1.318-1.318a4.5 4.5 0 116.364 6.364L12 21.682 4.318 12.682a4.5 4.5 0 010-6.364z"
            />
          </svg>
        </Button>
      )}
      LinkComponent={({ href, children, onClick }) => (
        <Link href={href} className="block h-full" onClick={onClick}>
          {children}
        </Link>
      )}
      ImageComponent={({ src, alt, sizes }) => (
        <div className="relative w-full h-full">
          <Image src={src} alt={alt} fill className="object-cover" sizes={sizes} />
        </div>
      )}
    />
  );
}
