import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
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
      const adminCheck = await api.checkIsAdmin();
      setIsAdmin(adminCheck.isAdmin);
      
      // Check if user is super admin (only if they're an admin)
      if (adminCheck.isAdmin) {
        try {
          const superAdminCheck = await api.checkIsSuperAdmin();
          setIsSuperAdmin(superAdminCheck.isSuperAdmin);
        } catch (error) {
          // If check fails, user is not super admin
          setIsSuperAdmin(false);
        }
      } else {
        setIsSuperAdmin(false);
      }
    } catch (error) {
      console.error('Auth check failed:', error);
      localStorage.removeItem('authToken');
      localStorage.removeItem('refreshToken');
      setUser(null);
      setIsAdmin(false);
      setIsSuperAdmin(false);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    checkAuth();
  }, []);

  const login = async (mobileNumber: string, password: string) => {
    const response = await api.adminLogin(mobileNumber, password);
    
    localStorage.setItem('authToken', response.accessToken);
    localStorage.setItem('refreshToken', response.refreshToken);
    
    setUser(response.user);
    setIsAdmin(true); // If login succeeds, user is admin
    
    // Check if user is super admin
    try {
      const superAdminCheck = await api.checkIsSuperAdmin();
      setIsSuperAdmin(superAdminCheck.isSuperAdmin);
    } catch (error) {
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

