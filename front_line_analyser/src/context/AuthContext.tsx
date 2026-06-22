// src/context/AuthContext.tsx
import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

const BASE_URL = 'http://192.168.1.166:8000';

interface User {
  id: number;
  username: string;
  email: string;
  is_staff: boolean;
  is_superuser: boolean;
}

interface AuthContextType {
  user: User | null;
  login: (username: string, password: string) => Promise<{ success: boolean; role: 'admin' | 'user' | null }>;
  logout: () => void;
  isLoading: boolean;
  isAuthenticated: boolean;
  isAdmin: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser]           = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      try { setUser(JSON.parse(storedUser)); } catch (_) {}
    }
    setIsLoading(false);
  }, []);

  const login = async (
    username: string,
    password: string
  ): Promise<{ success: boolean; role: 'admin' | 'user' | null }> => {
    try {
      const res  = await fetch(`${BASE_URL}/api/auth/login/`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok || !data.access) return { success: false, role: null };

      localStorage.setItem('access_token',  data.access);
      localStorage.setItem('refresh_token', data.refresh || '');

      const meRes = await fetch(`${BASE_URL}/api/auth/me/`, {
        headers: { Authorization: `Bearer ${data.access}` },
      });

      let userData: User;
      if (meRes.ok) {
        const me = await meRes.json();
        userData = {
          id:           me.id,
          username:     me.username,
          email:        me.email        || '',
          is_staff:     me.is_staff     || false,
          is_superuser: me.is_superuser || false,
        };
      } else {
        userData = {
          id:           data.user?.id           || 0,
          username:     data.user?.username     || username,
          email:        data.user?.email        || '',
          is_staff:     data.user?.is_staff     || false,
          is_superuser: data.user?.is_superuser || false,
        };
      }

      localStorage.setItem('user', JSON.stringify(userData));
      setUser(userData);

      const role = (userData.is_staff || userData.is_superuser) ? 'admin' : 'user';
      return { success: true, role };
    } catch (err) {
      console.error('Login error:', err);
      return { success: false, role: null };
    }
  };

  const logout = () => {
    const refresh = localStorage.getItem('refresh_token');
    if (refresh) {
      fetch(`${BASE_URL}/api/auth/logout/`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ refresh }),
      }).catch(() => {});
    }
    localStorage.clear();
    setUser(null);
  };

  const isAdmin = !!(user?.is_staff || user?.is_superuser);

  return (
    <AuthContext.Provider value={{
      user, login, logout,
      isLoading,
      isAuthenticated: !!user,
      isAdmin,
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};