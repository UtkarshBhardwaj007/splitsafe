'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import type { AuthUser } from '@/types';

const TOKEN_KEY = 'auth_token';

interface AuthContextType {
  user: AuthUser | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  register: (username: string, email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  getToken: () => string | null;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

// Helper to make authenticated requests
export function getStoredToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(TOKEN_KEY, token);
}

export function removeStoredToken(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(TOKEN_KEY);
}

// Authenticated fetch helper
export async function authFetch(url: string, options: RequestInit = {}): Promise<Response> {
  const token = getStoredToken();
  const headers = new Headers(options.headers);

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  return fetch(url, {
    ...options,
    headers,
    credentials: 'include', // Still send cookies as backup
  });
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  const getToken = useCallback(() => {
    return getStoredToken();
  }, []);

  const fetchUser = useCallback(async () => {
    try {
      const token = getStoredToken();
      console.log('[AuthContext] fetchUser - token exists:', !!token);

      if (!token) {
        console.log('[AuthContext] No token found, user is not logged in');
        setUser(null);
        setIsLoading(false);
        return;
      }

      const response = await authFetch('/api/auth/me');
      const data = await response.json();
      console.log('[AuthContext] fetchUser response:', data);

      if (data.success) {
        console.log('[AuthContext] User found:', data.user);
        setUser(data.user);
      } else {
        console.log('[AuthContext] Token invalid, clearing');
        removeStoredToken();
        setUser(null);
      }
    } catch (error) {
      console.error('[AuthContext] fetchUser error:', error);
      removeStoredToken();
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  const login = async (email: string, password: string) => {
    try {
      console.log('[AuthContext] Starting login request...');
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
        credentials: 'include',
      });

      console.log('[AuthContext] Login response status:', response.status);
      const data = await response.json();
      console.log('[AuthContext] Login response data:', data);

      if (data.success && data.token) {
        console.log('[AuthContext] Login successful, storing token');
        setStoredToken(data.token);
        setUser(data.user);
        return { success: true };
      }

      console.log('[AuthContext] Login failed:', data.error);
      return { success: false, error: data.error || 'Login failed' };
    } catch (error) {
      console.error('[AuthContext] Login network error:', error);
      return { success: false, error: 'Network error' };
    }
  };

  const register = async (username: string, email: string, password: string) => {
    try {
      console.log('[AuthContext] Starting register request...');
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, email, password }),
        credentials: 'include',
      });

      console.log('[AuthContext] Register response status:', response.status);
      const data = await response.json();
      console.log('[AuthContext] Register response data:', data);

      if (data.success && data.token) {
        console.log('[AuthContext] Register successful, storing token');
        setStoredToken(data.token);
        setUser(data.user);
        return { success: true };
      }

      console.log('[AuthContext] Register failed:', data.error);
      return { success: false, error: data.error || 'Registration failed' };
    } catch (error) {
      console.error('[AuthContext] Register network error:', error);
      return { success: false, error: 'Network error' };
    }
  };

  const logout = async () => {
    try {
      await authFetch('/api/auth/logout', { method: 'POST' });
    } finally {
      removeStoredToken();
      setUser(null);
      router.push('/login');
    }
  };

  const refreshUser = async () => {
    await fetchUser();
  };

  return (
    <AuthContext.Provider
      value={{ user, isLoading, login, register, logout, refreshUser, getToken }}
    >
      {children}
    </AuthContext.Provider>
  );
}
