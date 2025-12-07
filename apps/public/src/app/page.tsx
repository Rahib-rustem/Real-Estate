import Link from 'next/link';
import { Suspense } from 'react';
import { ListingCard } from '@/components/ListingCard';
import { Header } from '@/components/Header';
import { PropertyCategoryFilter } from '@/components/PropertyCategoryFilter';
import { getListings } from '@/lib/api';
import { ListingResponse, PropertyCategory } from '@apartments/shared';

interface HomeProps {
  searchParams: Promise<{ category?: string; page?: string }> | { category?: string; page?: string };
}

export default async function Home({ searchParams }: HomeProps) {
  let listings: ListingResponse[] = [];
  let error: string | null = null;

  // Handle searchParams - it might be a Promise in Next.js 15+ or an object in Next.js 14
  const params = searchParams instanceof Promise ? await searchParams : searchParams;

  // Get category from URL params
  const categoryParam = params.category;
  const propertyCategory = categoryParam && categoryParam !== PropertyCategory.ALL 
    ? (categoryParam as PropertyCategory)
    : undefined;

  // Get page number from URL params
  const page = parseInt(params.page || '1', 10);

  try {
    const response = await getListings({ 
      page, 
      limit: 24,
      propertyCategory: propertyCategory || undefined,
    });
    listings = response.data;
    console.log('Fetched listings:', listings);
  } catch (err) {
    error = 'Failed to load listings';
    console.error(err);
  }

  return (
    <div className="min-h-screen bg-warm">
      {/* Sticky Header */}
      <Header />

      {/* Search Bar */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1 relative">
              <svg className="absolute left-4 top-3.5 w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                type="text"
                placeholder="Əraziyə, ünvana görə axtar..."
                className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>
            <select className="px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white">
              <option>Bütün şəhərlər</option>
              <option>Bakı</option>
              <option>Gəncə</option>
              <option>Sumqayıt</option>
            </select>
            <select className="px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white">
              <option>Qiymət aralığı</option>
              <option>$500-dən aşağı</option>
              <option>$500 - $1000</option>
              <option>$1000 - $2000</option>
              <option>$2000-dən yuxarı</option>
            </select>
            <button className="px-6 py-3 bg-primary-900 text-white font-semibold rounded-lg hover:bg-primary-800 transition-colors">
              Axtar
            </button>
          </div>
        </div>
      </div>

      {/* Property Type Chips */}
      <Suspense fallback={
        <div className="bg-white border-b border-gray-100">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <div className="flex gap-2">
              <div className="px-4 py-2 rounded-full bg-gray-100 animate-pulse h-10 w-32" />
            </div>
          </div>
        </div>
      }>
        <PropertyCategoryFilter />
      </Suspense>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Error State */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-6 py-4 rounded-lg mb-6">
            Elanlar yüklənərkən xəta baş verdi
          </div>
        )}

        {/* Empty State */}
        {listings.length === 0 && !error ? (
          <div className="text-center py-20">
            <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
            </div>
            <h3 className="text-2xl font-bold text-primary-900 mb-3">Heç bir elan tapılmadı</h3>
            <p className="text-primary-600 mb-6">İlk elanı siz yerləşdirin</p>
            <Link
              href="/create"
              className="inline-flex items-center px-6 py-3 bg-accent-green text-white font-semibold rounded-lg hover:bg-green-600 transition-colors shadow-sm"
            >
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              İlk elanı əlavə et
            </Link>
          </div>
        ) : (
          /* Listings Grid */
          <>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-primary-900">
                {listings.length} elan mövcuddur
              </h2>
              <select className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white text-sm">
                <option>Sırala: Ən yenilər</option>
                <option>Qiymət: Aşağıdan yuxarı</option>
                <option>Qiymət: Yuxarıdan aşağı</option>
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {listings.map((listing) => (
                <ListingCard key={listing.id} listing={listing} />
              ))}
            </div>
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center space-x-2 mb-4">
                <div className="w-8 h-8 bg-primary-900 rounded-lg flex items-center justify-center">
                  <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                  </svg>
                </div>
                <span className="text-lg font-bold text-primary-900">Daşınmaz Əmlak</span>
              </div>
              <p className="text-sm text-primary-600">
                Daşınmaz əmlak alqı-satqısı və icarəsi üzrə etibarlı platformanız
              </p>
            </div>
            <div>
              <h3 className="font-semibold text-primary-900 mb-4">Alıcılar üçün</h3>
              <ul className="space-y-2 text-sm text-primary-600">
                <li><a href="#" className="hover:text-primary-900 transition-colors">Əmlak axtar</a></li>
                <li><a href="#" className="hover:text-primary-900 transition-colors">Yeni tikililər</a></li>
                <li><a href="#" className="hover:text-primary-900 transition-colors">İpoteka kalkulyatoru</a></li>
              </ul>
            </div>
            <div>
              <h3 className="font-semibold text-primary-900 mb-4">Satıcılar üçün</h3>
              <ul className="space-y-2 text-sm text-primary-600">
                <li><Link href="/create" className="hover:text-primary-900 transition-colors">Elan yerləşdir</Link></li>
                <li><a href="#" className="hover:text-primary-900 transition-colors">Qiymət təyin et</a></li>
                <li><a href="#" className="hover:text-primary-900 transition-colors">Satıcı məlumatları</a></li>
              </ul>
            </div>
            <div>
              <h3 className="font-semibold text-primary-900 mb-4">Şirkət</h3>
              <ul className="space-y-2 text-sm text-primary-600">
                <li><a href="#" className="hover:text-primary-900 transition-colors">Haqqımızda</a></li>
                <li><a href="#" className="hover:text-primary-900 transition-colors">Əlaqə</a></li>
                <li><a href="#" className="hover:text-primary-900 transition-colors">Şərtlər və Məxfilik</a></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-gray-200 mt-8 pt-8 text-center text-sm text-primary-600">
            <p>&copy; 2024 Daşınmaz Əmlak Platforması. Bütün hüquqlar qorunur.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
