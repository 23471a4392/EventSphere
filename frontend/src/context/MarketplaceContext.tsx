import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../api/client';
import { AppNotification, VendorCard } from '../types';
import { useAuth } from './AuthContext';

export interface ToastItem {
  id: number;
  message: string;
  variant: 'success' | 'error' | 'info';
}

interface MarketplaceContextType {
  compareIds: number[];
  toggleCompare: (vendorId: number) => void;
  clearCompare: () => void;
  favoriteIds: number[];
  toggleFavorite: (vendorId: number) => Promise<void>;
  unreadNotifications: number;
  refreshNotifications: () => Promise<void>;
  toasts: ToastItem[];
  notify: (message: string, variant?: 'success' | 'error' | 'info') => void;
  dismissToast: (id: number) => void;
}

const MarketplaceContext = createContext<MarketplaceContextType | undefined>(undefined);

export function MarketplaceProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [compareIds, setCompareIds] = useState<number[]>(() => {
    try {
      const saved = localStorage.getItem('eventsphere_compare_ids');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [favoriteIds, setFavoriteIds] = useState<number[]>([]);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (message: string, variant: 'success' | 'error' | 'info' = 'info') => {
      const id = Date.now() + Math.floor(Math.random() * 1000);
      setToasts((prev) => [...prev, { id, message, variant }]);
      setTimeout(() => dismissToast(id), 4000);
    },
    [dismissToast]
  );

  useEffect(() => {
    localStorage.setItem('eventsphere_compare_ids', JSON.stringify(compareIds));
  }, [compareIds]);

  const refreshNotifications = useCallback(async () => {
    if (!user) {
      setUnreadNotifications(0);
      return;
    }
    try {
      const list = await api.get<AppNotification[]>('/notifications?unread_only=true');
      setUnreadNotifications(list.length);
    } catch {
      // ignore
    }
  }, [user]);

  useEffect(() => {
    if (user?.role === 'customer') {
      api
        .get<VendorCard[]>('/favorites')
        .then((list) => setFavoriteIds(list.map((v) => v.id)))
        .catch(() => setFavoriteIds([]));
    } else {
      setFavoriteIds([]);
    }
    refreshNotifications();
  }, [user, refreshNotifications]);

  const toggleCompare = (vendorId: number) => {
    setCompareIds((prev) => {
      if (prev.includes(vendorId)) {
        return prev.filter((id) => id !== vendorId);
      }
      if (prev.length >= 4) {
        notify('You can compare up to 4 vendors at a time.', 'info');
        return prev;
      }
      notify('Added vendor to comparison tray.', 'success');
      return [...prev, vendorId];
    });
  };

  const clearCompare = () => setCompareIds([]);

  const toggleFavorite = async (vendorId: number) => {
    if (!user) {
      notify('Please sign in as a customer to save favorite vendors.', 'info');
      return;
    }
    if (user.role !== 'customer') {
      notify('Only customer accounts can maintain a wishlist.', 'info');
      return;
    }
    try {
      const res = await api.post<{ favorited: boolean; vendor_id: number }>(
        `/favorites/${vendorId}/toggle`
      );
      setFavoriteIds((prev) =>
        res.favorited ? [...prev, vendorId] : prev.filter((id) => id !== vendorId)
      );
      notify(res.favorited ? 'Saved to Favorites.' : 'Removed from Favorites.', 'success');
    } catch (err: any) {
      notify(err.message || 'Could not update favorite.', 'error');
    }
  };

  return (
    <MarketplaceContext.Provider
      value={{
        compareIds,
        toggleCompare,
        clearCompare,
        favoriteIds,
        toggleFavorite,
        unreadNotifications,
        refreshNotifications,
        toasts,
        notify,
        dismissToast,
      }}
    >
      {children}
    </MarketplaceContext.Provider>
  );
}

export function useMarketplace() {
  const ctx = useContext(MarketplaceContext);
  if (!ctx) throw new Error('useMarketplace must be used inside MarketplaceProvider');
  return ctx;
}
