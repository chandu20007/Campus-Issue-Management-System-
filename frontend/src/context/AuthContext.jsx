import React, { createContext, useContext, useEffect, useState } from 'react';
import API from '../services/api';
import jwt_decode from 'jwt-decode';
import { useNavigate } from 'react-router-dom';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  // `user` is `undefined` while we validate token on startup, `null` means no user.
  const [user, setUser] = useState(undefined);
  const [authChecked, setAuthChecked] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      try {
        const payload = jwt_decode(token);
        // check exp
        if (payload.exp && payload.exp * 1000 < Date.now()) {
          localStorage.removeItem('token');
          setUser(null);
        } else {
          setUser(payload);
        }
      } catch (err) {
        setUser(null);
      }
    } else {
      setUser(null);
    }
    setAuthChecked(true);
  }, []);

  const login = (token) => {
    localStorage.setItem('token', token);
    try {
      const payload = jwt_decode(token);
      setUser(payload);
    } catch (err) {
      setUser(null);
    }
    // After successful login, redirect to the public Home page
    navigate('/');
  };

  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
    navigate('/login');
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, isAuthenticated: !!user, authChecked }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
