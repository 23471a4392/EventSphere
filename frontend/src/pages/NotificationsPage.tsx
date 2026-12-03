import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck } from 'lucide-react';
import { api } from '../api/client';
import { AppNotification } from '../types';
import { EmptyState } from '../components/EmptyState';
import { useMarketplace } from '../context/MarketplaceContext';

export function NotificationsPage() {
  const { refreshNotifications } = useMarketplace();
  const [items, setItems] = useState<AppNotification[]>([]);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    api
      .get<AppNotification[]>(`/notifications${filter === 'unread' ? '?unread_only=true' : ''}`)
      .then(setItems)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [filter]);

  const markRead = async (id: number) => {
    await api.patch(`/notifications/${id}/read`);
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
    refreshNotifications();
  };

  const markAllRead = async () => {
    await api.post('/notifications/read-all');
    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
    refreshNotifications();
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-[#e4d7c3] pb-5">
        <div>
          <span className="text-xs font-semibold uppercase tracking-widest text-burgundy">
            Activity Center
          </span>
          <h1 className="font-display mt-1 text-3xl font-bold text-charcoal">Notifications</h1>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border border-[#dfd2be] bg-ivory-50 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`rounded-md px-3 py-1 font-medium ${filter === 'all' ? 'bg-burgundy text-ivory-50' : 'text-charcoal-600'}`}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => setFilter('unread')}
              className={`rounded-md px-3 py-1 font-medium ${filter === 'unread' ? 'bg-burgundy text-ivory-50' : 'text-charcoal-600'}`}
            >
              Unread
            </button>
          </div>
          <button type="button" onClick={markAllRead} className="btn-secondary text-xs">
            <CheckCheck className="h-3.5 w-3.5" /> Mark All Read
          </button>
        </div>
      </div>

      {loading ? (
        <div className="space-y-2.5">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-20 animate-pulse rounded-xl bg-ivory-200" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Bell className="h-5 w-5" />}
          title="You're all caught up"
          description="Booking updates, new quotations, and client messages will appear here."
        />
      ) : (
        <div className="space-y-3">
          {items.map((n) => (
            <div
              key={n.id}
              className={`luxury-card flex flex-wrap items-center justify-between gap-3 rounded-xl p-4 ${
                !n.is_read ? 'border-l-4 border-l-burgundy bg-gold-50/40' : ''
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-ivory-200 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-charcoal-600">
                    {n.type}
                  </span>
                  <span className="text-[11px] text-charcoal-400">
                    {new Date(n.created_at).toLocaleString()}
                  </span>
                </div>
                <h2 className="mt-1 text-sm font-bold text-charcoal">{n.title}</h2>
                <p className="text-xs text-charcoal-600">{n.message}</p>
              </div>
              <div className="flex items-center gap-2">
                {n.link_url && (
                  <Link to={n.link_url} onClick={() => !n.is_read && markRead(n.id)} className="btn-secondary px-3 py-1 text-xs">
                    Open
                  </Link>
                )}
                {!n.is_read && (
                  <button type="button" onClick={() => markRead(n.id)} className="btn-ghost text-xs">
                    Mark read
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
