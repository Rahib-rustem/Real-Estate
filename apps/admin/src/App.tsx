import { useState } from 'react';
import { Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ToastProvider } from './contexts/ToastContext';
import { I18nProvider, useI18n } from './contexts/I18nContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { Sidebar } from './components/Sidebar';
import { LanguageSwitcher } from './components/LanguageSwitcher';
import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { Statistics } from './pages/Statistics';
import { ModerationQueue } from './pages/ModerationQueue';
import { AuditLogs } from './pages/AuditLogs';
import { Agencies } from './pages/Agencies';
import { Users } from './pages/Users';
import { AdminUsers } from './pages/AdminUsers';
import { RolesPermissions } from './pages/RolesPermissions';
import { Locations } from './pages/Locations';
import { Listings } from './pages/Listings';
import { Promotions } from './pages/Promotions';
import { Transactions } from './pages/Transactions';
import { CMS } from './pages/CMS';
import { UserManagement } from './pages/UserManagement';
import { SupportTickets } from './pages/SupportTickets';
import { ResidentialComplexes } from './pages/ResidentialComplexes';
import { NewsletterSubscribers } from './pages/NewsletterSubscribers';
import { NotFound } from './pages/NotFound';
import { ErrorPage } from './pages/ErrorPage';
import { ServerError } from './pages/ServerError';
import { ErrorBoundary } from './components/ErrorBoundary';

function AppContent() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout, isAdmin } = useAuth();
  const { t } = useI18n();
  const [sidebarOpen, setSidebarOpen] = useState(false);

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

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col lg:ml-64">
      {/* Header */}
        <header className="bg-white/80 backdrop-blur-lg shadow-sm border-b border-gray-200/50 sticky top-0 z-30">
          <div className="px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
              {/* Mobile menu button */}
              <button
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden p-2.5 hover:bg-gray-100 active:bg-gray-200 rounded-xl transition-all duration-200 hover:scale-105 active:scale-95"
                aria-label="Open menu"
              >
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
              </button>


              {/* Right side actions */}
              <div className="flex items-center space-x-3 ml-auto">
              <LanguageSwitcher />
              <button 
                className="relative p-2.5 hover:bg-gray-100 active:bg-gray-200 rounded-xl transition-all duration-200 hover:scale-105 active:scale-95 group"
                aria-label="Notifications"
              >
                <svg
                  className="w-6 h-6 text-gray-600 group-hover:text-blue-600 transition-colors"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
                  />
                </svg>
                <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full ring-2 ring-white"></span>
              </button>
              <div className="flex items-center space-x-3 pl-4 border-l border-gray-200">
                <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center shadow-md ring-2 ring-blue-100">
                  <svg
                    className="w-5 h-5 text-white"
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
                <div className="hidden md:block">
                  <div className="text-sm font-semibold text-gray-900">
                    {user?.profileData?.firstName 
                      ? `${user.profileData.firstName} ${user.profileData.lastName || ''}`.trim()
                      : user?.mobileNumber || 'Admin User'}
                  </div>
                  <div className="text-xs text-gray-500">
                    {isAdmin ? t('admin.regularAdmin') : t('common.name')}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 bg-gradient-to-br from-gray-50/50 to-white">
        <Routes>
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Statistics />
              </ProtectedRoute>
            }
          />
          <Route
            path="/moderation-queue"
            element={
              <ProtectedRoute>
                <ModerationQueue />
              </ProtectedRoute>
            }
          />
          <Route
            path="/agencies"
            element={
              <ProtectedRoute>
                <Agencies />
              </ProtectedRoute>
            }
          />
          <Route
            path="/audit-logs"
            element={
              <ProtectedRoute>
                <AuditLogs />
              </ProtectedRoute>
            }
          />
          <Route
            path="/users"
            element={
              <ProtectedRoute requireSuperAdmin>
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
              <ProtectedRoute>
                <Locations />
              </ProtectedRoute>
            }
          />
          <Route
            path="/listings"
            element={
              <ProtectedRoute>
                <Listings />
              </ProtectedRoute>
            }
          />
          <Route
            path="/promotions"
            element={
              <ProtectedRoute>
                <Promotions />
              </ProtectedRoute>
            }
          />
          <Route
            path="/transactions"
            element={
              <ProtectedRoute>
                <Transactions />
              </ProtectedRoute>
            }
          />
          <Route
            path="/cms"
            element={
              <ProtectedRoute>
                <CMS />
              </ProtectedRoute>
            }
          />
          <Route
            path="/user-management"
            element={
              <ProtectedRoute>
                <UserManagement />
              </ProtectedRoute>
            }
          />
          <Route
            path="/support-tickets"
            element={
              <ProtectedRoute>
                <SupportTickets />
              </ProtectedRoute>
            }
          />
          <Route
            path="/residential-complexes"
            element={
              <ProtectedRoute>
                <ResidentialComplexes />
              </ProtectedRoute>
            }
          />
          <Route
            path="/newsletter-subscribers"
            element={
              <ProtectedRoute>
                <NewsletterSubscribers />
              </ProtectedRoute>
            }
          />
          {/* Error Pages */}
          <Route path="/500" element={<ServerError />} />
          <Route path="/error" element={<ErrorPage />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      </div>
    </div>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <I18nProvider>
        <AuthProvider>
          <ToastProvider>
            <AppContent />
          </ToastProvider>
        </AuthProvider>
      </I18nProvider>
    </ErrorBoundary>
  );
}

export default App;

