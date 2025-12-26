import Link from 'next/link';

export function Footer() {
  return (
    <footer className="bg-gray-900 text-white mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Company Info */}
          <div className="col-span-1 md:col-span-2">
            <Link href="/" className="flex items-center space-x-2 mb-4">
              <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center">
                <svg className="w-6 h-6 text-gray-900" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                </svg>
              </div>
              <span className="text-xl font-bold">Daşınmaz Əmlak</span>
            </Link>
            <p className="text-gray-400 text-sm mb-4">
              Azərbaycanın ən böyük daşınmaz əmlak platforması. Mənzil, ev, torpaq və kommersiya obyektləri.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="font-semibold text-lg mb-4">Sürətli keçidlər</h3>
            <ul className="space-y-2 text-sm text-gray-400">
              <li>
                <Link href="/" className="hover:text-white transition-colors">
                  Ana səhifə
                </Link>
              </li>
              <li>
                <Link href="/" className="hover:text-white transition-colors">
                  Mənzillər
                </Link>
              </li>
              <li>
                <Link href="/" className="hover:text-white transition-colors">
                  Evlər
                </Link>
              </li>
              <li>
                <Link href="/" className="hover:text-white transition-colors">
                  Yeni tikililər
                </Link>
              </li>
              <li>
                <Link href="/create" className="hover:text-white transition-colors">
                  Elan yerləşdir
                </Link>
              </li>
            </ul>
          </div>

          {/* Support */}
          <div>
            <h3 className="font-semibold text-lg mb-4">Dəstək</h3>
            <ul className="space-y-2 text-sm text-gray-400">
              <li>
                <Link href="/contact" className="hover:text-white transition-colors">
                  Əlaqə
                </Link>
              </li>
              <li>
                <Link href="/faq" className="hover:text-white transition-colors">
                  FAQ
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-white transition-colors">
                  İstifadə qaydaları
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-white transition-colors">
                  Məxfilik siyasəti
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-white transition-colors">
                  Haqqımızda
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Copyright */}
        <div className="border-t border-gray-800 mt-8 pt-8 text-center text-sm text-gray-400">
          <p>&copy; {new Date().getFullYear()} Daşınmaz Əmlak. Bütün hüquqlar qorunur.</p>
        </div>
      </div>
    </footer>
  );
}
