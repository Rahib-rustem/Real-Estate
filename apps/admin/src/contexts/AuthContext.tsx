import React, { createContext, useContext, useState, useEffect, useRef, ReactNode } from 'react';
import { User, AuthResponse } from '@apartments/shared';
import * as api from '../lib/api';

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
  const authCheckedRef = useRef(false); // Prevent duplicate auth checks

  const checkAuth = async () => {
    const token = localStorage.getItem('authToken');
    if (!token) {
      setIsLoading(false);
      return;
    }

    try {
      // Fetch user info
      const userData = await api.getCurrentUser();
      setUser(userData);
      
      // Check if user is admin
      try {
        const adminCheck = await api.checkIsAdmin();
        setIsAdmin(adminCheck.isAdmin);
        
        // Check if user is super admin (only if they're an admin)
        if (adminCheck.isAdmin) {
          try {
            const superAdminCheck = await api.checkIsSuperAdmin();
            setIsSuperAdmin(superAdminCheck.isSuperAdmin);
          } catch (error) {
            // If check fails, user is not super admin
            console.warn('Super admin check failed:', error);
            setIsSuperAdmin(false);
          }
        } else {
          setIsSuperAdmin(false);
        }
      } catch (error: any) {
        // If admin check fails with 401, clear auth and return
        if (error.response?.status === 401) {
          console.warn('Admin check failed - not an admin or token invalid');
          localStorage.removeItem('authToken');
          localStorage.removeItem('refreshToken');
          setUser(null);
          setIsAdmin(false);
          setIsSuperAdmin(false);
          return;
        }
        // For other errors, assume not admin but keep user logged in
        console.warn('Admin check error:', error);
        setIsAdmin(false);
        setIsSuperAdmin(false);
      }
    } catch (error: any) {
      // If getCurrentUser fails with 401, clear auth
      if (error.response?.status === 401) {
        console.warn('Auth check failed - token invalid or expired');
        localStorage.removeItem('authToken');
        localStorage.removeItem('refreshToken');
        setUser(null);
        setIsAdmin(false);
        setIsSuperAdmin(false);
      } else {
        // For other errors, log but don't clear auth
        console.error('Auth check error:', error);
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    // Prevent duplicate auth checks in React StrictMode
    if (authCheckedRef.current) return;
    authCheckedRef.current = true;

    checkAuth();
  }, []);

  const login = async (mobileNumber: string, password: string) => {
    const response = await api.adminLogin(mobileNumber, password);
    
    // Store tokens first
    localStorage.setItem('authToken', response.accessToken);
    localStorage.setItem('refreshToken', response.refreshToken);
    
    // Dispatch custom event to notify WebSocket hook of token change
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('authTokenChanged'));
    }
    
    // Set user state
    setUser(response.user);
    setIsAdmin(true); // If login succeeds, user is admin
    
    // Check if user is super admin (with error handling)
    try {
      const superAdminCheck = await api.checkIsSuperAdmin();
      setIsSuperAdmin(superAdminCheck.isSuperAdmin);
    } catch (error) {
      // If super admin check fails, user is still admin but not super admin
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

