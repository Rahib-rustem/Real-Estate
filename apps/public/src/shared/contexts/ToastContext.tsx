'use client';

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  type ReactNode,
} from 'react';
import { NotificationModal, NotificationType } from '../components/modals';

interface NotificationItem {
  id: string;
  message: string;
  type: NotificationType;
  title?: string;
}

interface ToastContextType {
  showToast: (message: string, type: NotificationType, title?: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [currentNotification, setCurrentNotification] = useState<NotificationItem | null>(null);

  const showToast = useCallback((message: string, type: NotificationType, title?: string) => {
    const id = Date.now().toString() + Math.random().toString(36).substr(2, 9);
    const notification: NotificationItem = { id, message, type, title };

    setCurrentNotification((current) => {
      if (current) {
        setNotifications((prev) => [...prev, notification]);
        return current;
      }
      return notification;
    });
  }, []);

  const handleClose = () => {
    setCurrentNotification(null);
    // Show next notification in queue after a short delay
    setTimeout(() => {
      setNotifications((prev) => {
        if (prev.length > 0) {
          const next = prev[0];
          setCurrentNotification(next);
          return prev.slice(1);
        }
        return prev;
      });
    }, 300);
  };

  // Auto-close success notifications after 3 seconds
  useEffect(() => {
    if (currentNotification && currentNotification.type === 'success') {
      const timer = setTimeout(() => {
        setCurrentNotification(null);
        // Show next notification in queue after a short delay
        setTimeout(() => {
          setNotifications((prev) => {
            if (prev.length > 0) {
              const next = prev[0];
              setCurrentNotification(next);
              return prev.slice(1);
            }
            return prev;
          });
        }, 300);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [currentNotification]);

  const contextValue = useMemo(() => ({ showToast }), [showToast]);

  return (
    <ToastContext.Provider value={contextValue}>
      {children}
      {currentNotification && (
        <NotificationModal
          isOpen={true}
          onClose={handleClose}
          type={currentNotification.type}
          title={currentNotification.title}
          message={currentNotification.message}
        />
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (context === undefined) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}

