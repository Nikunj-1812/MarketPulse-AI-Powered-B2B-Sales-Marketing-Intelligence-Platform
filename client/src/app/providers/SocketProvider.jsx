import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthProvider';
import { useToast } from './ToastProvider';
import { notificationsApi } from '@/services/operations.api';

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const { user } = useAuth();
  const toast = useToast();
  const [unreadCount, setUnreadCount] = useState(0);
  const [recentNotifications, setRecentNotifications] = useState([]);
  const [connected, setConnected] = useState(false);

  const syncNotifications = useCallback(async () => {
    try {
      const res = await notificationsApi.list({ page: 1, limit: 8 });
      setUnreadCount(res.data?.unreadCount || 0);
      setRecentNotifications(res.data?.items || []);
    } catch {
      // Ignore silent background sync error
    }
  }, []);

  useEffect(() => {
    if (!user) {
      return undefined;
    }

    let active = true;

    notificationsApi
      .list({ page: 1, limit: 8 })
      .then((res) => {
        if (active) {
          setUnreadCount(res.data?.unreadCount || 0);
          setRecentNotifications(res.data?.items || []);
        }
      })
      .catch(() => {});

    const socketUrl = import.meta.env.VITE_SOCKET_URL || window.location.origin;
    const socket = io(socketUrl, {
      withCredentials: true,
      transports: ['websocket', 'polling'],
    });

    socket.on('connect', () => {
      if (active) setConnected(true);
    });

    socket.on('disconnect', () => {
      if (active) setConnected(false);
    });

    socket.on('notification:new', (payload) => {
      if (!active) return;
      if (typeof payload?.unreadCount === 'number') {
        setUnreadCount(payload.unreadCount);
      }
      if (payload?.notification) {
        setRecentNotifications((prev) => [
          payload.notification,
          ...prev.filter((n) => n._id !== payload.notification._id),
        ].slice(0, 8));
        toast.info(payload.notification.title, payload.notification.message);
      }
    });

    socket.on('notification:unread_count', (payload) => {
      if (active && typeof payload?.unreadCount === 'number') {
        setUnreadCount(payload.unreadCount);
      }
    });

    return () => {
      active = false;
      socket.disconnect();
    };
  }, [user, toast]);

  return (
    <SocketContext.Provider
      value={{
        connected: Boolean(user && connected),
        unreadCount: user ? unreadCount : 0,
        recentNotifications: user ? recentNotifications : [],
        setUnreadCount,
        setRecentNotifications,
        syncNotifications,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
}

export function useRealtimeNotifications() {
  const ctx = useContext(SocketContext);
  if (!ctx) {
    throw new Error('useRealtimeNotifications must be used inside SocketProvider');
  }
  return ctx;
}
