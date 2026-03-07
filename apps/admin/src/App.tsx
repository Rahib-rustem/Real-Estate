import { useEffect, useRef, useState, lazy, Suspense } from 'react';
import { Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './shared/contexts/AuthContext';
import { ToastProvider } from './shared/contexts/ToastContext';
import { I18nProvider, useI18n } from './shared/contexts/I18nContext';
import { ProtectedRoute, Sidebar, LanguageSwitcher, Button, Card, CardContent, CardHeader, NotificationButton } from './shared/components';
import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { Home } from './pages/Home';
import { ModerationQueue } from './pages/ModerationQueue';
import { AuditLogs } from './pages/AuditLogs';
import { Agencies } from './pages/Agencies';
import { Users } from './pages/Users';
import { AdminUsers } from './pages/AdminUsers';
import { RolesPermissions } from './pages/RolesPermissions';
import { Locations } from './pages/Locations';
import { Listings } from './pages/Listings';
import { ListingDetail } from './pages/ListingDetail';
import { AllNotifications } from './pages/AllNotifications';
import { SystemErrors } from './pages/SystemErrors';
import { SystemErrorDetail } from './pages/SystemErrorDetail';
import { SystemBackups } from './pages/SystemBackups';
import { Promotions } from './pages/Promotions';
import { Packages } from './pages/Packages';
import { Balances } from './pages/Balances';
import { Trials } from './pages/Trials';
import { Settings } from './pages/Settings';
import { Taxonomy } from './pages/Taxonomy';
import { UserManagement } from './pages/UserManagement';
import { SupportTickets } from './pages/SupportTickets';
import { ResidentialComplexes } from './pages/ResidentialComplexes';
import { NewsletterSubscribers } from './pages/NewsletterSubscribers';
import { BusinessApplications } from './pages/BusinessApplications';
import { BackgroundMusic } from './pages/BackgroundMusic';
import { PaidServices } from './pages/PaidServices';
import { NotFound } from './pages/NotFound';
import { ErrorPage } from './pages/ErrorPage';
import { ServerError } from './pages/ServerError';
import { ErrorBoundary } from './shared/components/ErrorBoundary';

const Statistics = lazy(() => import('./pages/Statistics'));
const CMS = lazy(() => import('./pages/CMS'));
const Transactions = lazy(() => import('./pages/Transactions'));

function RouteFallback() {
  return (
    <div className="flex-1 flex items-center justify-center min-h-[200px]" aria-hidden="true">
      <div className="animate-spin rounded-full h-10 w-10 border-2 border-indigo-500 border-t-transparent" />
    </div>
  );
}

function AppContent() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout, isAdmin } = useAuth();
  const { t } = useI18n();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (!profileMenuRef.current?.contains(event.target as Node)) {
        setProfileMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Check if we're on an auth page (login, register)
  const isAuthPage = location.pathname === '/login' || location.pathname === '/register';

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // If on auth page, render without sidebar and header
  if (isAuthPage) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
        </Routes>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-50 flex">
      {/* Sidebar */}
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} onLogout={handleLogout} />

      {/* Main Content Area - min-w-0 allows table overflow scroll to work on small screens */}
      <div className="flex-1 flex flex-col min-w-0 lg:ml-64">
      {/* Header */}
        <header className="bg-white/80 backdrop-blur-lg shadow-sm border-b border-gray-200/50 sticky top-0 z-30">
          <div className="px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
              {/* Mobile menu button */}
              <Button
                onClick={() => setSidebarOpen(true)}
                variant="ghost"
                size="sm"
                className="lg:hidden p-2.5 h-auto hover:bg-gray-100 active:bg-gray-200 rounded-xl transition-all duration-200 hover:scale-105 active:scale-95"
                aria-label={t('common.openMenu')}
                icon={(
                  <svg
                    className="w-6 h-6 text-gray-700"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M4 6h16M4 12h16M4 18h16"
                    />
                  </svg>
                )}
              />


              {/* Right side actions */}
              <div className="flex items-center space-x-3 ml-auto">
                <LanguageSwitcher />
                <NotificationButton />
                <div className="pl-4 border-l border-gray-200 relative" ref={profileMenuRef}>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setProfileMenuOpen((open) => !open)}
                    className="h-auto px-3 py-2 rounded-xl hover:bg-gray-100 justify-start"
                    aria-haspopup="menu"
                    aria-expanded={profileMenuOpen}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center shadow-sm ring-1 ring-blue-100 flex-shrink-0">
                        <svg
                          className="w-4 h-4 text-white"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                          />
                        </svg>
                      </div>
                      <div className="hidden md:block text-left">
                        <div className="text-sm font-semibold text-gray-900">
                          {user?.profileData?.firstName
                            ? `${user.profileData.firstName} ${user.profileData.lastName || ''}`.trim()
                            : user?.mobileNumber || t('admin.adminUser')}
                        </div>
                        <div className="text-xs text-gray-500">
                          {isAdmin ? t('admin.regularAdmin') : t('common.name')}
                        </div>
                      </div>
                      <svg
                        className="w-4 h-4 text-gray-500"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </div>
                  </Button>

                  {profileMenuOpen && (
                    <Card
                      padding="none"
                      shadow="lg"
                      className="absolute right-0 mt-2 w-64 z-50 overflow-hidden"
                      aria-label={t('common.profile')}
                    >
                      <CardHeader className="mb-0 border-b border-gray-100 p-4">
                        <div className="text-sm font-semibold text-gray-900">
                          {user?.profileData?.firstName
                            ? `${user.profileData.firstName} ${user.profileData.lastName || ''}`.trim()
                            : user?.mobileNumber || t('admin.adminUser')}
                        </div>
                        <div className="text-xs text-gray-500">
                          {isAdmin ? t('admin.regularAdmin') : t('common.name')}
                        </div>
                      </CardHeader>
                      <CardContent className="p-2">
                        <div className="space-y-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="w-full justify-start text-left"
                          onClick={() => {
                            setProfileMenuOpen(false);
                            navigate('/settings');
                          }}
                        >
                          {t('admin.settings')}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="w-full justify-start text-left text-red-600 hover:text-red-700 hover:bg-red-50"
                          onClick={handleLogout}
                        >
                          {t('auth.logout')}
                        </Button>
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </div>
              </div>
          </div>
        </div>
      </header>

      {/* Main Content - min-w-0 for table overflow containment on small screens */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 bg-gradient-to-br from-gray-50/50 to-white">
        <Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Home />
              </ProtectedRoute>
            }
          />
          <Route
            path="/statistics"
            element={
              <ProtectedRoute requiredPermission="statistics.read">
                <Statistics />
              </ProtectedRoute>
            }
          />
          <Route
            path="/moderation-queue"
            element={
              <ProtectedRoute requiredPermission="moderation_queue.read">
                <ModerationQueue />
              </ProtectedRoute>
            }
          />
          <Route
            path="/agencies"
            element={
              <ProtectedRoute requiredPermission="agencies.read">
                <Agencies />
              </ProtectedRoute>
            }
          />
          <Route
            path="/audit-logs"
            element={
              <ProtectedRoute requiredPermission="audit_logs.read">
                <AuditLogs />
              </ProtectedRoute>
            }
          />
          <Route
            path="/users"
            element={
              <ProtectedRoute requiredPermission="users.read">
                <Users />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin-users"
            element={
              <ProtectedRoute requireSuperAdmin>
                <AdminUsers />
              </ProtectedRoute>
            }
          />
          <Route
            path="/roles-permissions"
            element={
              <ProtectedRoute requireSuperAdmin>
                <RolesPermissions />
              </ProtectedRoute>
            }
          />
          <Route
            path="/locations"
            element={
              <ProtectedRoute requiredPermission="locations.read">
                <Locations />
              </ProtectedRoute>
            }
          />
          <Route
            path="/listings"
            element={
              <ProtectedRoute requiredPermission="listings.read">
                <Listings />
              </ProtectedRoute>
            }
          />
          <Route
            path="/listings/:id"
            element={
              <ProtectedRoute requiredPermission="listings.read">
                <ListingDetail />
              </ProtectedRoute>
            }
          />
          <Route
            path="/notifications"
            element={
              <ProtectedRoute>
                <AllNotifications />
              </ProtectedRoute>
            }
          />
          <Route
            path="/system/errors"
            element={
              <ProtectedRoute>
                <SystemErrors />
              </ProtectedRoute>
            }
          />
          <Route
            path="/system/errors/:id"
            element={
              <ProtectedRoute>
                <SystemErrorDetail />
              </ProtectedRoute>
            }
          />
          <Route
            path="/system/backup"
            element={
              <ProtectedRoute>
                <SystemBackups />
              </ProtectedRoute>
            }
          />
          <Route
            path="/promotions"
            element={
              <ProtectedRoute requiredPermission="listings.read">
                <Promotions />
              </ProtectedRoute>
            }
          />
          <Route
            path="/packages"
            element={
              <ProtectedRoute requiredPermission="listings.read">
                <Packages />
              </ProtectedRoute>
            }
          />
          <Route
            path="/balances"
            element={
              <ProtectedRoute requiredPermission="listings.read">
                <Balances />
              </ProtectedRoute>
            }
          />
          <Route
            path="/trials"
            element={
              <ProtectedRoute requiredPermission="listings.read">
                <Trials />
              </ProtectedRoute>
            }
          />
          <Route
            path="/transactions"
            element={
              <ProtectedRoute requiredPermission="listings.read">
                <Transactions />
              </ProtectedRoute>
            }
          />
          <Route
            path="/cms"
            element={
              <ProtectedRoute requiredPermission="listings.read">
                <CMS />
              </ProtectedRoute>
            }
          />
          <Route
            path="/settings"
            element={
              <ProtectedRoute requiredPermission="settings.manage">
                <Settings />
              </ProtectedRoute>
            }
          />
          <Route
            path="/taxonomy"
            element={
              <ProtectedRoute requiredPermission="taxonomy.manage">
                <Taxonomy />
              </ProtectedRoute>
            }
          />
          <Route
            path="/user-management"
            element={
              <ProtectedRoute requiredPermission="user_management.read">
                <UserManagement />
              </ProtectedRoute>
            }
          />
          <Route
            path="/support-tickets"
            element={
              <ProtectedRoute requiredPermission="support.read">
                <SupportTickets />
              </ProtectedRoute>
            }
          />
          <Route
            path="/residential-complexes"
            element={
              <ProtectedRoute requiredPermission="listings.read">
                <ResidentialComplexes />
              </ProtectedRoute>
            }
          />
          <Route
            path="/newsletter-subscribers"
            element={
              <ProtectedRoute requiredPermission="newsletter_subscribers.read">
                <NewsletterSubscribers />
              </ProtectedRoute>
            }
          />
          <Route
            path="/business-applications"
            element={
              <ProtectedRoute requiredPermission="business_applications.read">
                <BusinessApplications />
              </ProtectedRoute>
            }
          />
          <Route
            path="/background-music"
            element={
              <ProtectedRoute requiredPermission="cms.read">
                <BackgroundMusic />
              </ProtectedRoute>
            }
          />
          <Route
            path="/system/paid-services"
            element={
              <ProtectedRoute requiredPermission="settings.manage">
                <PaidServices />
              </ProtectedRoute>
            }
          />
          {/* Error Pages */}
          <Route path="/500" element={<ServerError />} />
          <Route path="/error" element={<ErrorPage />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
        </Suspense>
      </main>
      </div>
    </div>
  );
}

function App() {
  return (
    <I18nProvider>
      <ErrorBoundary>
        <AuthProvider>
          <ToastProvider>
            <AppContent />
          </ToastProvider>
        </AuthProvider>
      </ErrorBoundary>
    </I18nProvider>
  );
}

export default App;
