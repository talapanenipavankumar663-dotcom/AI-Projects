import React, { createContext, useContext, useState, useEffect } from 'react';
import { authApi } from '../api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('sri_pragna_token') || null);
  const [loading, setLoading] = useState(true);

  // Initialize from storage & verify with /auth/me/
  useEffect(() => {
    const initAuth = async () => {
      const storedToken = localStorage.getItem('sri_pragna_token');
      if (storedToken) {
        try {
          const res = await authApi.getMe();
          setUser(res.data.user);
          setProfile(res.data.profile);
          setToken(storedToken);
        } catch (err) {
          console.warn('Session expired or invalid:', err);
          logout();
        }
      }
      setLoading(false);
    };
    initAuth();
  }, []);

  const login = async (email, password) => {
    const res = await authApi.login({ email, password });
    const { token: newToken, user: newUser, profile: newProfile } = res.data;
    localStorage.setItem('sri_pragna_token', newToken);
    localStorage.setItem('sri_pragna_user', JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
    setProfile(newProfile);
    return newUser;
  };

  const logout = () => {
    localStorage.removeItem('sri_pragna_token');
    localStorage.removeItem('sri_pragna_user');
    setToken(null);
    setUser(null);
    setProfile(null);
  };

  const value = {
    user,
    profile,
    token,
    loading,
    isAuthenticated: !!user,
    isAdmin: user?.role === 'ADMIN',
    isTeacher: user?.role === 'TEACHER',
    isStudent: user?.role === 'STUDENT',
    isParent: user?.role === 'PARENT',
    login,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
