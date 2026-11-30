import React, { createContext, useContext, useEffect, useState } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('sq_auth_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem('sq_auth_token')));

  useEffect(() => {
    const token = localStorage.getItem('sq_auth_token');
    if (!token) {
      setLoading(false);
      return;
    }

    api
      .get('/auth/me')
      .then((res) => {
        setUser(res.data.user);
        localStorage.setItem('sq_auth_user', JSON.stringify(res.data.user));
      })
      .catch(() => {
        localStorage.removeItem('sq_auth_token');
        localStorage.removeItem('sq_auth_user');
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const persistSession = (token, userData) => {
    localStorage.setItem('sq_auth_token', token);
    localStorage.setItem('sq_auth_user', JSON.stringify(userData));
    setUser(userData);
  };

  const registerStudent = async (payload) => {
    const res = await api.post('/auth/student/register', payload);
    persistSession(res.data.token, res.data.user);
    return res.data;
  };

  const loginStudent = async (identifier, password) => {
    const res = await api.post('/auth/student/login', { identifier, password });
    persistSession(res.data.token, res.data.user);
    return res.data;
  };

  const loginAdmin = async (identifier, password) => {
    const res = await api.post('/auth/admin/login', { identifier, password });
    persistSession(res.data.token, res.data.user);
    return res.data;
  };

  const logout = () => {
    localStorage.removeItem('sq_auth_token');
    localStorage.removeItem('sq_auth_user');
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        isStudent: user?.role === 'student',
        isAdmin: user?.role === 'admin',
        registerStudent,
        loginStudent,
        loginAdmin,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
