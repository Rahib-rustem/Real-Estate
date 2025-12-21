'use client';

import Link from 'next/link';
import { useFavorites } from '@/shared/hooks/favorites';
import { ListingCard } from '@/shared/components/listings';

export default function FavoritesView() {
  const { favorites } = useFavorites();

  return (
    <div className="bg-warm min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold text-primary-900">Seçilmiş elanlar</h1>
            <p className="text-primary-600 mt-2">Seçdikləriniz burada saxlanılır</p>
          </div>
          <Link
            href="/"
            className="px-4 py-2 bg-primary-900 text-white rounded-lg font-semibold hover:bg-primary-800 transition-colors"
          >
            Ana səhifəyə qayıt
          </Link>
        </div>

        {favorites.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-2xl shadow-sm">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4.318 6.318a4.5 4.5 0 016.364 0L12 7.636l1.318-1.318a4.5 4.5 0 116.364 6.364L12 21.682 4.318 12.682a4.5 4.5 0 010-6.364z"
                />
              </svg>
            </div>
            <h3 className="text-xl font-bold text-primary-900 mb-2">Hələ seçilmiş elan yoxdur</h3>
            <p className="text-primary-600 mb-4">Bəyəndiyiniz elanları ürək ikonuna klikləyin</p>
            <Link
              href="/"
              className="inline-flex items-center px-5 py-3 bg-primary-900 text-white rounded-lg font-semibold hover:bg-primary-800 transition-colors"
            >
              Elanlara bax
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {favorites.map((listing) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

