import { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import api from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);

  async function refreshNotifications() {
    const token = localStorage.getItem('bijlibuddy_token');
    if (!token) {
      setUnreadCount(0);
      return;
    }
    try {
      const response = await api.get('/notifications');
      setUnreadCount(response.data.unreadCount || 0);
    } catch (error) {
      // Ignore transient notification fetch errors
    }
  }

  async function refreshUser() {
    const token = localStorage.getItem('bijlibuddy_token');
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const response = await api.get('/auth/me');
      setUser(response.data.user);
      await refreshNotifications();
    } catch (error) {
      localStorage.removeItem('bijlibuddy_token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refreshUser();
  }, []);

  useEffect(() => {
    if (!user) return undefined;

    const socketUrl = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';
    const socket = io(socketUrl, {
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 3
    });

    socket.on('connect', () => {
      socket.emit('join:user', user.id);
    });

    socket.on('notification:new', () => {
      refreshNotifications();
    });

    return () => {
      socket.disconnect();
    };
  }, [user]);

  async function login(email, password) {
    const response = await api.post('/auth/login', { email, password });
    localStorage.setItem('bijlibuddy_token', response.data.token);
    setUser(response.data.user);
    await refreshNotifications();
    return response.data.user;
  }

  async function register(formData) {
    const response = await api.post('/auth/register', formData);
    localStorage.setItem('bijlibuddy_token', response.data.token);
    setUser(response.data.user);
    await refreshNotifications();
    return response.data.user;
  }

  function logout() {
    localStorage.removeItem('bijlibuddy_token');
    setUser(null);
    setUnreadCount(0);
  }

  function updateUserState(updatedUser) {
    setUser(updatedUser);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        unreadCount,
        login,
        register,
        logout,
        refreshUser,
        refreshNotifications,
        updateUserState
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
