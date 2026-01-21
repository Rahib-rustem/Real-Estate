'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { isLoggedIn, getCurrentUser, logout } from '@/shared/libs/api';
import { useI18n } from '@/shared/contexts/I18nContext';
import { LanguageSwitcher } from './LanguageSwitcher';
import { NotificationBell } from './NotificationBell';

export function Header() {
  const router = useRouter();
  const { t } = useI18n();
  const [loggedIn, setLoggedIn] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [showUserMenu, setShowUserMenu] = useState(false);

  const checkAuthStatus = () => {
    setLoggedIn(isLoggedIn());
    setUser(getCurrentUser());
  };

  useEffect(() => {
    // Check login status on mount
    checkAuthStatus();

    // Listen for storage changes (when user logs in/out in other tabs or components)
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'authToken' || e.key === 'user') {
        checkAuthStatus();
      }
    };

    // Listen for custom auth events (for same-tab updates)
    const handleAuthChange = () => {
      checkAuthStatus();
    };

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('authStateChanged', handleAuthChange);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('authStateChanged', handleAuthChange);
    };
  }, []);

  const handleLogout = () => {
    logout();
    setLoggedIn(false);
    setUser(null);
    setShowUserMenu(false);
    router.push('/');
  };

  return (
    <header className="sticky top-0 z-50 bg-white border-b border-gray-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center space-x-2 flex-shrink-0">
            <div className="w-10 h-10 bg-gray-900 rounded-lg flex items-center justify-center" style={{ backgroundColor: '#111827' }}>
              <svg className="w-6 h-6" fill="none" stroke="#ffffff" viewBox="0 0 24 24" style={{ display: 'block' }}>
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} stroke="#ffffff" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
            </div>
            <span className="text-xl font-bold" style={{ color: '#111827' }}>Daşınmaz Əmlak</span>
          </Link>

          {/* Navigation */}
          <nav className="hidden md:flex items-center space-x-6">
            <Link href="/" className="text-primary-900 hover:text-primary-700 font-medium transition-colors">
              Alış
            </Link>
            <Link href="/" className="text-primary-600 hover:text-primary-700 font-medium transition-colors">
              Kirayə
            </Link>
            <Link href="/" className="text-primary-600 hover:text-primary-700 font-medium transition-colors">
              Yeni tikililər
            </Link>
          </nav>

          {/* Actions */}
          <div className="flex items-center space-x-3">
            <LanguageSwitcher />
            <Link
              href="/favorites"
              className="p-2.5 hover:bg-gray-100 rounded-lg transition-colors"
              title="Seçilmişlər"
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            >
              <svg className="w-6 h-6" fill="none" stroke="#4B5563" viewBox="0 0 24 24" style={{ display: 'block' }}>
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  stroke="#4B5563"
                  d="M4.318 6.318a4.5 4.5 0 016.364 0L12 7.636l1.318-1.318a4.5 4.5 0 116.364 6.364L12 21.682 4.318 12.682a4.5 4.5 0 010-6.364z"
                />
              </svg>
            </Link>

            {/* Notification Bell - Only show when logged in */}
            {loggedIn && <NotificationBell />}

            <Link
              href="/create"
              className="inline-flex items-center px-5 py-2.5 font-semibold rounded-lg transition-all shadow-sm hover:shadow-md"
              style={{ backgroundColor: '#16a34a', color: '#ffffff', display: 'inline-flex' }}
            >
              <svg className="w-5 h-5 mr-1.5" fill="none" stroke="#ffffff" viewBox="0 0 24 24" style={{ display: 'block' }}>
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} stroke="#ffffff" d="M12 4v16m8-8H4" />
              </svg>
              <span>{t('listings.createListing') || 'Yeni elan'}</span>
            </Link>

            {/* User Menu or Login Link */}
            {loggedIn ? (
              <div className="relative z-[110]">
                <button
                  onClick={() => setShowUserMenu(!showUserMenu)}
                  className="p-2.5 hover:bg-gray-100 rounded-lg transition-colors relative z-[110]"
                  aria-label="User menu"
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                >
                  <svg className="w-6 h-6" fill="none" stroke="#4B5563" viewBox="0 0 24 24" style={{ display: 'block' }}>
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} stroke="#4B5563" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                </button>

                {/* Dropdown Menu */}
                {showUserMenu && (
                  <>
                    {/* Backdrop */}
                    <div
                      className="fixed inset-0 z-[100]"
                      onClick={() => setShowUserMenu(false)}
                    />

                    {/* Menu */}
                    <div className="absolute right-0 mt-2 w-64 bg-white rounded-lg shadow-lg border border-gray-200 py-2 z-[110]">
                      {/* User Info */}
                      <div className="px-4 py-3 border-b border-gray-100">
                        <p className="text-sm font-semibold text-primary-900">
                          {user?.profileData?.firstName && user?.profileData?.lastName
                            ? `${user.profileData.firstName} ${user.profileData.lastName}`
                            : user?.mobileNumber}
                        </p>
                        <p className="text-xs text-primary-600 mt-1">{user?.mobileNumber}</p>
                      </div>

                      {/* Menu Items */}
                      <div className="py-1">
                        <Link
                          href="/cabinet"
                          className="block px-4 py-2 text-sm text-primary-700 hover:bg-gray-50 transition-colors"
                          onClick={() => setShowUserMenu(false)}
                        >
                          {t('profile.myProfile')}
                        </Link>
                      </div>

                      {/* Logout */}
                      <div className="border-t border-gray-100 py-1">
                        <button
                          onClick={handleLogout}
                          className="block w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-gray-50 transition-colors"
                        >
                          {t('auth.logout')}
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <Link
                href="/login"
                className="inline-flex items-center px-4 py-2.5 hover:bg-gray-100 font-semibold rounded-lg transition-colors"
                style={{ color: '#111827', display: 'inline-flex' }}
              >
                <span>{t('auth.login') || 'Giriş'}</span>
              </Link>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
