import React, { createContext, useContext, useState, useEffect } from 'react';
import { User } from '../types';
import { authService } from '../services/api';

export type Role = 'admin' | 'operator' | 'viewer';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  role: Role | null;
  isAdmin: boolean;
  isOperator: boolean;
  isAuditor: boolean;
  /** Admin or Operator: may perform management/mutation actions. */
  canManage: boolean;
  login: (u: string, p: string) => Promise<User>;
  register: (data: { username: string; email: string; password: string; full_name?: string; role?: string }) => Promise<void>;
  logout: () => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('aquatrust_token'));
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    const fetchUser = async () => {
      const storedToken = localStorage.getItem('aquatrust_token');
      if (storedToken && storedToken !== 'undefined' && storedToken !== 'null') {
        try {
          const u = await authService.getMe();
          setUser(u);
        } catch (err) {
          console.error("Token verification failed", err);
          localStorage.removeItem('aquatrust_token');
          setToken(null);
          setUser(null);
        }
      } else {
        localStorage.removeItem('aquatrust_token');
        setToken(null);
        setUser(null);
      }
      setIsLoading(false);
    };
    fetchUser();
  }, []);

  const login = async (u: string, p: string): Promise<User> => {
    const trimmedUsername = u.trim();
    const res = await authService.login(trimmedUsername, p);
    if (!res || !res.access_token) {
      throw new Error('Authentication response did not contain an access token.');
    }
    localStorage.setItem('aquatrust_token', res.access_token);
    setToken(res.access_token);
    setUser(res.user);
    return res.user;
  };

  const register = async (data: { username: string; email: string; password: string; full_name?: string; role?: string }) => {
    await authService.register(data);
    await login(data.username, data.password);
  };

  const logout = () => {
    localStorage.removeItem('aquatrust_token');
    setToken(null);
    setUser(null);
  };

  const role: Role | null = user ? (user.role as Role) : null;
  const isAdmin = role === 'admin';
  const isOperator = role === 'operator';
  const isAuditor = role === 'viewer';
  const canManage = isAdmin || isOperator;

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!user,
        role,
        isAdmin,
        isOperator,
        isAuditor,
        canManage,
        login,
        register,
        logout,
        isLoading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
