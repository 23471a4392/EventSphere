import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  CalendarCheck,
  Compass,
  FileText,
  Heart,
  MessageSquare,
  Star,
  Wallet,
} from 'lucide-react';
import { api, formatCurrency } from '../api/client';
import { Booking, Quotation, VendorCard as VendorCardType } from '../types';
import { useAuth } from '../context/AuthContext';
import { useMarketplace } from '../context/MarketplaceContext';
import { StatusBadge } from '../components/StatusBadge';
import { VendorCard } from '../components/VendorCard';

export function CustomerDashboardPage() {
  const { user } = useAuth();
  const { favoriteIds, unreadNotifications } = useMarketplace();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [recentlyViewed, setRecentlyViewed] = useState<VendorCardType[]>([]);
  const [summary, setSummary] = useState<{
    total_committed: number;
    pending_value: number;
    simulated_paid_count: number;
    upcoming_events: number;
    spend_by_event_type: Array<{ event_type: string; bookings_count: number; total_amount: number }>;
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get<Booking[]>('/bookings/my'),
      api.get<Quotation[]>('/quotations/my'),
      api.get<VendorCardType[]>('/vendors/recently-viewed'),
      api.get<any>('/bookings/my/summary').catch(() => null),
    ])
      .then(([b, q, rv, sum]) => {
        setBookings(b);
        setQuotations(q);
        setRecentlyViewed(rv);
        if (sum) setSummary(sum);
      })
      .finally(() => setLoading(false));
  }, []);

  const activeBookings = bookings.filter(
    (b) => !['Cancelled', 'Rejected', 'Completed'].includes(b.status)
  );
  const pendingQuotes = quotations.filter((q) => q.status === 'Sent');

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-[#e4d7c3] pb-5">
        <div>
          <span className="text-xs font-semibold uppercase tracking-widest text-burgundy">
            Celebration Concierge
          </span>
          <h1 className="font-display mt-1 text-3xl font-bold text-charcoal">
            Welcome, {user?.full_name}
          </h1>
          <p className="mt-1 text-sm text-charcoal-600">
            Track your event bookings, review incoming quotations, and curate your dream vendor shortlist.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/vendors" className="btn-primary text-xs">
            <Compass className="h-3.5 w-3.5" /> Explore Vendors
          </Link>
          <Link to="/quotations" className="btn-secondary text-xs">
            <FileText className="h-3.5 w-3.5" /> Manage Quotes
          </Link>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Link to="/bookings" className="luxury-card rounded-xl p-4 hover:border-burgundy/40 transition-colors">
          <div className="flex items-center justify-between text-xs text-charcoal-500">
            <span>Active Bookings</span>
            <CalendarCheck className="h-4 w-4 text-burgundy" />
          </div>
          <p className="font-display mt-2 text-3xl font-bold text-charcoal">{activeBookings.length}</p>
          <p className="mt-0.5 text-[11px] text-charcoal-400">{bookings.length} total reservations</p>
        </Link>

        <Link to="/quotations" className="luxury-card rounded-xl p-4 hover:border-burgundy/40 transition-colors">
          <div className="flex items-center justify-between text-xs text-charcoal-500">
            <span>Pending Quotes</span>
            <FileText className="h-4 w-4 text-gold-600" />
          </div>
          <p className="font-display mt-2 text-3xl font-bold text-burgundy">{pendingQuotes.length}</p>
          <p className="mt-0.5 text-[11px] text-charcoal-400">Awaiting your decision</p>
        </Link>

        <Link to="/favorites" className="luxury-card rounded-xl p-4 hover:border-burgundy/40 transition-colors">
          <div className="flex items-center justify-between text-xs text-charcoal-500">
            <span>Saved Favorites</span>
            <Heart className="h-4 w-4 text-burgundy" />
          </div>
          <p className="font-display mt-2 text-3xl font-bold text-charcoal">{favoriteIds.length}</p>
          <p className="mt-0.5 text-[11px] text-charcoal-400">Curated studio shortlist</p>
        </Link>

        <Link to="/notifications" className="luxury-card rounded-xl p-4 hover:border-burgundy/40 transition-colors">
          <div className="flex items-center justify-between text-xs text-charcoal-500">
            <span>Unread Alerts</span>
            <Bell className="h-4 w-4 text-forest" />
          </div>
          <p className="font-display mt-2 text-3xl font-bold text-forest">{unreadNotifications}</p>
          <p className="mt-0.5 text-[11px] text-charcoal-400">Updates & messages</p>
        </Link>
      </div>

      {/* Main Grid */}
      <div className="mt-7 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Recent Bookings */}
        <section className="luxury-card rounded-xl p-5 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-2xl font-bold text-charcoal">Recent Bookings</h2>
            <Link to="/bookings" className="text-xs font-semibold text-burgundy hover:underline">
              View All →
            </Link>
          </div>
          {loading ? (
            <div className="h-40 animate-pulse rounded-lg bg-ivory-200" />
          ) : bookings.length === 0 ? (
            <p className="py-6 text-center text-sm text-charcoal-500">
              No bookings yet. Explore studios to start planning!
            </p>
          ) : (
            <div className="space-y-3">
              {bookings.slice(0, 4).map((b) => (
                <div
                  key={b.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-ivory-200 bg-ivory p-3.5 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-burgundy">{b.booking_code}</span>
                      <StatusBadge status={b.status} />
                    </div>
                    <p className="mt-1 font-semibold text-charcoal">
                      {b.vendor_name} — {b.event_type}
                    </p>
                    <p className="text-charcoal-500">
                      {b.event_date} • {b.event_location}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-charcoal">{formatCurrency(b.total_amount)}</p>
                    <Link to="/bookings" className="text-[11px] font-medium text-burgundy hover:underline">
                      Manage
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Quick Actions & Pending Quotes */}
        <section className="space-y-4 lg:col-span-5">
          <div className="luxury-card rounded-xl p-5">
            <h2 className="font-display mb-3 text-2xl font-bold text-charcoal">
              Incoming Quotations
            </h2>
            {pendingQuotes.length === 0 ? (
              <p className="text-xs text-charcoal-500">No pending quotations requiring action.</p>
            ) : (
              <div className="space-y-2.5">
                {pendingQuotes.slice(0, 3).map((q) => (
                  <div key={q.id} className="rounded-lg border border-gold-200 bg-gold-50/60 p-3 text-xs">
                    <div className="flex justify-between font-semibold">
                      <span className="text-charcoal">{q.vendor_name}</span>
                      <span className="text-burgundy">{formatCurrency(q.total_amount)}</span>
                    </div>
                    <p className="mt-0.5 text-charcoal-600">{q.title}</p>
                    <Link to="/quotations" className="mt-1.5 inline-block font-semibold text-burgundy hover:underline">
                      Review Breakdown →
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="luxury-card rounded-xl p-5">
            <h2 className="font-display mb-3 text-xl font-bold text-charcoal">Quick Shortcuts</h2>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <Link to="/events" className="flex items-center gap-2 rounded-lg border border-ivory-200 bg-ivory p-2.5 font-medium hover:border-burgundy/40">
                <CalendarCheck className="h-4 w-4 text-burgundy" /> Event Planner
              </Link>
              <Link to="/messages" className="flex items-center gap-2 rounded-lg border border-ivory-200 bg-ivory p-2.5 font-medium hover:border-burgundy/40">
                <MessageSquare className="h-4 w-4 text-burgundy" /> Inbox
              </Link>
              <Link to="/reviews" className="flex items-center gap-2 rounded-lg border border-ivory-200 bg-ivory p-2.5 font-medium hover:border-burgundy/40">
                <Star className="h-4 w-4 text-gold-600" /> Reviews
              </Link>
              <Link to="/compare" className="flex items-center gap-2 rounded-lg border border-ivory-200 bg-ivory p-2.5 font-medium hover:border-burgundy/40">
                <Compass className="h-4 w-4 text-forest" /> Compare
              </Link>
            </div>
          </div>

          {summary && (
            <div className="luxury-card rounded-xl p-5">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="font-display flex items-center gap-1.5 text-xl font-bold text-charcoal">
                  <Wallet className="h-4 w-4 text-burgundy" /> Spending Insights
                </h2>
                <Link to="/events" className="text-[11px] font-semibold text-burgundy hover:underline">
                  Budget Planner →
                </Link>
              </div>
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="rounded-lg bg-ivory p-2.5">
                  <span className="text-[10px] uppercase text-charcoal-400">Committed Spend</span>
                  <p className="font-display text-lg font-bold text-burgundy">
                    {formatCurrency(summary.total_committed)}
                  </p>
                </div>
                <div className="rounded-lg bg-ivory p-2.5">
                  <span className="text-[10px] uppercase text-charcoal-400">Pending Proposals</span>
                  <p className="font-display text-lg font-bold text-charcoal">
                    {formatCurrency(summary.pending_value)}
                  </p>
                </div>
              </div>
              {summary.spend_by_event_type.length > 0 && (
                <div className="mt-3 space-y-2 border-t border-ivory-200 pt-3">
                  {summary.spend_by_event_type.slice(0, 4).map((row) => {
                    const maxSpend = Math.max(1, summary.spend_by_event_type[0].total_amount);
                    return (
                      <div key={row.event_type} className="space-y-1 text-[11px]">
                        <div className="flex justify-between">
                          <span className="font-medium text-charcoal">{row.event_type}</span>
                          <span className="text-charcoal-500">
                            {row.bookings_count} booking{row.bookings_count === 1 ? '' : 's'} • {formatCurrency(row.total_amount)}
                          </span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-ivory-200">
                          <div
                            className="h-full rounded-full bg-forest"
                            style={{ width: `${Math.max(8, Math.round((row.total_amount / maxSpend) * 100))}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Recently Viewed */}
      {recentlyViewed.length > 0 && (
        <section className="mt-8">
          <h2 className="font-display mb-4 text-2xl font-bold text-charcoal">Recently Viewed Studios</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {recentlyViewed.slice(0, 4).map((v) => (
              <VendorCard key={v.id} vendor={v} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
