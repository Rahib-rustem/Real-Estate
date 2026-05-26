import Link from 'next/link';

export function ListingDetailNotFound() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center px-4">
      <h1 className="text-xl sm:text-2xl font-semibold text-gray-900 mb-2">
        Elan mövcud deyil
      </h1>
      <p className="text-gray-600 mb-6 text-center">
        Axtardığınız elan tapılmadı və ya silinmişdir.
      </p>
      <Link
        href="/listings"
        className="inline-flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700"
      >
        Elanlara bax
      </Link>
    </div>
  );
}
