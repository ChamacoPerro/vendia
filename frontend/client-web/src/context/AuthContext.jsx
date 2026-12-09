import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../services/api';

const AuthContext = createContext(null);

function isTokenValid(token) {
  if (!token || typeof token !== 'string') return false;
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return false;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const payload = JSON.parse(atob(base64));
    if (!payload.exp) return true;
    return payload.exp * 1000 > Date.now();
  } catch (e) {
    return false;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const savedToken = localStorage.getItem('vendia_token');
    const savedUser = localStorage.getItem('vendia_user');
    if (savedToken && savedUser && isTokenValid(savedToken)) {
      try {
        setUser(JSON.parse(savedUser));
      } catch (e) {
        localStorage.removeItem('vendia_token');
        localStorage.removeItem('vendia_user');
      }
    } else {
      localStorage.removeItem('vendia_token');
      localStorage.removeItem('vendia_user');
    }
    setLoading(false);

    const handleExpired = () => {
      setUser(null);
    };
    window.addEventListener('vendia:auth-expired', handleExpired);
    return () => window.removeEventListener('vendia:auth-expired', handleExpired);
  }, []);

  const login = async (correo, password) => {
    const res = await api.auth.login(correo, password);
    const { token, usuario } = res.data;
    localStorage.setItem('vendia_token', token);
    localStorage.setItem('vendia_user', JSON.stringify(usuario));
    setUser(usuario);
    return usuario;
  };

  const register = async (nombre, correo, password) => {
    const res = await api.auth.register({ nombre, correo, password, rolNombre: 'Comprador' });
    const { token, usuario } = res.data;
    if (token) {
      localStorage.setItem('vendia_token', token);
      localStorage.setItem('vendia_user', JSON.stringify(usuario));
      setUser(usuario);
    }
    return usuario;
  };

  const logout = () => {
    localStorage.removeItem('vendia_token');
    localStorage.removeItem('vendia_user');
    setUser(null);
  };

  const hasRole = (...roles) => {
    if (!user || !user.rol) return false;
    return roles.map(r => r.toLowerCase()).includes(user.rol.toLowerCase());
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, hasRole }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
