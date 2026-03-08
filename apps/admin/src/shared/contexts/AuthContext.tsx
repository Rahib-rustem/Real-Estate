import { createContext, useContext, useState, useEffect, useRef, ReactNode } from 'react';
import { User } from '@apartments/shared';
import {
  useLazyGetCurrentUserQuery,
  useLazyCheckIsAdminQuery,
  useLazyCheckIsSuperAdminQuery,
  useLoginMutation,
} from '@/api/authApi';

interface AuthContextType {
  user: User | null;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (mobileNumber: string, password: string) => Promise<void>;
  logout: () => void;
  checkAuth: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const authCheckedRef = useRef(false);

  const [getCurrentUser] = useLazyGetCurrentUserQuery();
  const [checkIsAdmin] = useLazyCheckIsAdminQuery();
  const [checkIsSuperAdmin] = useLazyCheckIsSuperAdminQuery();
  const [loginMutation] = useLoginMutation();

  const checkAuth = async () => {
    const token = localStorage.getItem('authToken');
    if (!token) {
      setIsLoading(false);
      return;
    }

    try {
      const userResult = await getCurrentUser();
      const userData = userResult.data;
      if (userData) setUser(userData);
      
      try {
        const adminResult = await checkIsAdmin();
        const isAdminUser = adminResult.data?.isAdmin ?? false;
        setIsAdmin(isAdminUser);
        
        if (isAdminUser) {
          try {
            const superResult = await checkIsSuperAdmin();
            setIsSuperAdmin(superResult.data?.isSuperAdmin ?? false);
          } catch (error) {
            console.warn('Super admin check failed:', error);
            setIsSuperAdmin(false);
          }
        } else {
          setIsSuperAdmin(false);
        }
      } catch (error: any) {
        if (error?.status === 401 || error?.originalStatus === 401) {
          console.warn('Admin check failed - not an admin or token invalid');
          localStorage.removeItem('authToken');
          localStorage.removeItem('refreshToken');
          setUser(null);
          setIsAdmin(false);
          setIsSuperAdmin(false);
          return;
        }
        console.warn('Admin check error:', error);
        setIsAdmin(false);
        setIsSuperAdmin(false);
      }
    } catch (error: any) {
      if (error?.status === 401 || error?.originalStatus === 401) {
        console.warn('Auth check failed - token invalid or expired');
        localStorage.removeItem('authToken');
        localStorage.removeItem('refreshToken');
        setUser(null);
        setIsAdmin(false);
        setIsSuperAdmin(false);
      } else {
        console.error('Auth check error:', error);
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (authCheckedRef.current) return;
    authCheckedRef.current = true;
    checkAuth();
  }, []);

  const login = async (mobileNumber: string, password: string) => {
    const response = await loginMutation({ mobileNumber, password }).unwrap();
    
    localStorage.setItem('authToken', response.accessToken);
    localStorage.setItem('refreshToken', response.refreshToken ?? '');
    
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('authTokenChanged'));
    }
    
    setUser(response.user);
    setIsAdmin(true);
    
    try {
      const superResult = await checkIsSuperAdmin();
      setIsSuperAdmin(superResult.data?.isSuperAdmin ?? false);
    } catch (error) {
      console.warn('Super admin check failed during login:', error);
      setIsSuperAdmin(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('authToken');
    localStorage.removeItem('refreshToken');
    setUser(null);
    setIsAdmin(false);
    setIsSuperAdmin(false);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAdmin,
        isSuperAdmin,
        isLoading,
        isAuthenticated: !!user && isAdmin,
        login,
        logout,
        checkAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

