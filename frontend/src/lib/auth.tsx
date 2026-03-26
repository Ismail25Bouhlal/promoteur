'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { User } from '@/types';
import { authApi } from '@/lib/api';

interface RegisterData {
  companyName: string;
  ice: string;
  phone: string;
  name: string;
  email: string;
  password: string;
}

interface PendingRegistration {
  pendingRegistrationId: string;
  email: string;
  expiresInSeconds: number;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (email: string, password: string) => Promise<void>;
  register: (data: RegisterData) => Promise<PendingRegistration>;
  verifyRegistration: (pendingRegistrationId: string, code: string) => Promise<void>;
  resendVerificationCode: (pendingRegistrationId: string, email: string) => Promise<PendingRegistration>;
  requestPasswordReset: (email: string) => Promise<string>;
  resetPassword: (token: string, newPassword: string) => Promise<string>;
  logout: () => void;
  updateUser: (updatedUser: User) => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  token: null,
  login: async () => {},
  register: async () => ({ pendingRegistrationId: '', email: '', expiresInSeconds: 0 }),
  verifyRegistration: async () => {},
  resendVerificationCode: async () => ({ pendingRegistrationId: '', email: '', expiresInSeconds: 0 }),
  requestPasswordReset: async () => '',
  resetPassword: async () => '',
  logout: () => {},
  updateUser: () => {},
  isLoading: true,
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    try {
      const storedToken = localStorage.getItem('token');
      const storedUser = localStorage.getItem('user');

      if (storedToken && storedUser) {
        setToken(storedToken);
        setUser(JSON.parse(storedUser));
      }
    } catch {
      // Clear broken persisted auth state to avoid infinite loading.
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      setToken(null);
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleAuthSuccess = (newToken: string, newUser: any) => {
    localStorage.setItem('token', newToken);
    localStorage.setItem('user', JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);

    if (newUser.role === 'SUPER_ADMIN') {
      router.push('/admin/dashboard');
    } else {
      router.push('/dashboard');
    }
  };

  const login = async (email: string, password: string) => {
    const response = await authApi.login(email, password);
    const { token: newToken, user: newUser } = response.data;
    handleAuthSuccess(newToken, newUser);
  };

  const register = async (data: RegisterData) => {
    const response = await authApi.register(data);
    return response.data;
  };

  const verifyRegistration = async (pendingRegistrationId: string, code: string) => {
    const response = await authApi.verifyRegistration(pendingRegistrationId, code);
    const { token: newToken, user: newUser } = response.data;
    handleAuthSuccess(newToken, newUser);
  };

  const resendVerificationCode = async (pendingRegistrationId: string, email: string) => {
    const response = await authApi.resendVerificationCode(pendingRegistrationId, email);
    return response.data;
  };

  const requestPasswordReset = async (email: string) => {
    const response = await authApi.requestPasswordReset(email);
    return response.data.message;
  };

  const resetPassword = async (token: string, newPassword: string) => {
    const response = await authApi.resetPassword(token, newPassword);
    return response.data.message;
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
    router.push('/login');
  };

  const updateUser = (updatedUser: User) => {
    setUser(updatedUser);
    localStorage.setItem('user', JSON.stringify(updatedUser));
  };

  return (
    <AuthContext.Provider value={{ user, token, login, register, verifyRegistration, resendVerificationCode, requestPasswordReset, resetPassword, logout, updateUser, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
