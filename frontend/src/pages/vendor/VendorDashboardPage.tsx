import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BadgeCheck,
  Calendar,
  CalendarCheck,
  DollarSign,
  Download,
  FileText,
  Image,
  MessageSquare,
  Package,
  Settings,
  Star,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api, formatCurrency } from '../../api/client';
import { VendorDetail } from '../../types';
import { StatusBadge } from '../../components/StatusBadge';
import { useMarketplace } from '../../context/MarketplaceContext';

export function VendorDashboardPage() {
  const { notify } = useMarketplace();
  const [data, setData] = useState<{
    vendor: VendorDetail;
    stats: {
      total_bookings: number;
      pending_requests: number;
      confirmed_bookings: number;
      completed_events: number;
      revenue: number;
      average_rating: number;
      review_count: number;
      packages_count: number;
      portfolio_count: number;
    };
    monthly_series: Array<{ month: string; revenue: number; bookings: number }>;
    package_breakdown?: Array<{
      package_id: number | null;
      package_name: string;
      bookings_count: number;
      revenue: number;
    }>;
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get<any>('/vendors/me/dashboard')
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="h-64 animate-pulse rounded-2xl bg-ivory-200" />
      </div>
    );
  }

  if (!data) return null;
  const { vendor, stats, monthly_series, package_breakdown = [] } = data;
  const maxPkgRevenue = Math.max(1, ...package_breakdown.map((p) => p.revenue));

  const handleExportCsv = async () => {
    try {
      await api.downloadFile('/vendors/me/analytics/export', `${vendor.slug || 'studio'}-analytics.csv`);
      notify('Monthly revenue analytics CSV downloaded.', 'success');
    } catch (err: any) {
      notify(err.message || 'CSV export failed.', 'error');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Studio Header */}
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-[#e4d7c3] pb-5">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-widest text-burgundy">
              Vendor Studio Workspace
            </span>
            <StatusBadge status={vendor.approval_status} />
            {vendor.is_verified && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-forest">
                <BadgeCheck className="h-3.5 w-3.5" /> Verified
              </span>
            )}
          </div>
          <h1 className="font-display mt-1 text-3xl font-bold text-charcoal">
            {vendor.business_name}
          </h1>
          <p className="text-xs text-charcoal-500">
            {vendor.city} • {stats.packages_count} active packages • {stats.portfolio_count} portfolio photos
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={handleExportCsv} className="btn-secondary text-xs">
            <Download className="h-3.5 w-3.5" /> Export Revenue CSV
          </button>
          <Link to={`/vendors/${vendor.id}`} className="btn-secondary text-xs">
            Preview Public Listing
          </Link>
          <Link to="/vendor/bookings" className="btn-primary text-xs">
            Manage Requests ({stats.pending_requests})
          </Link>
        </div>
      </div>

      {vendor.approval_status === 'pending' && (
        <div className="mb-6 rounded-xl border border-gold-300 bg-gold-50 p-4 text-xs text-charcoal">
          <strong>Studio Pending Admin Approval:</strong> You can already customize your packages,
          portfolio, and calendar. Your studio will appear in public search once approved by an administrator.
        </div>
      )}
      {vendor.approval_status === 'rejected' && (
        <div className="mb-6 rounded-xl border border-burgundy-300 bg-burgundy-50 p-4 text-xs text-burgundy">
          <strong>Application Notice:</strong> {vendor.rejection_reason || 'Please update your studio details and contact support.'}
        </div>
      )}

      {/* 6 Required Dashboard KPIs */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        <StatCard label="Total Bookings" value={String(stats.total_bookings)} icon={<CalendarCheck className="h-4 w-4 text-burgundy" />} />
        <StatCard label="Pending Requests" value={String(stats.pending_requests)} icon={<FileText className="h-4 w-4 text-gold-600" />} />
        <StatCard label="Confirmed" value={String(stats.confirmed_bookings)} icon={<BadgeCheck className="h-4 w-4 text-forest" />} />
        <StatCard label="Completed Events" value={String(stats.completed_events)} icon={<Calendar className="h-4 w-4 text-charcoal" />} />
        <StatCard label="Booking Revenue" value={formatCurrency(stats.revenue)} icon={<DollarSign className="h-4 w-4 text-burgundy" />} />
        <StatCard
          label="Average Rating"
          value={stats.average_rating > 0 ? `${stats.average_rating.toFixed(1)}★` : 'New'}
          sub={`${stats.review_count} reviews`}
          icon={<Star className="h-4 w-4 fill-gold text-gold" />}
        />
      </div>

      {/* Navigation Shortcuts + Analytics Chart */}
      <div className="mt-7 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="luxury-card rounded-2xl p-5 lg:col-span-7">
          <h2 className="font-display mb-3 text-2xl font-bold text-charcoal">
            Confirmed & Completed Revenue Trend
          </h2>
          {monthly_series.length === 0 ? (
            <p className="py-12 text-center text-xs text-charcoal-500">
              Revenue trends will chart automatically once bookings are confirmed.
            </p>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthly_series}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5d9c6" />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#494341' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#494341' }} />
                  <Tooltip formatter={(val: any) => formatCurrency(Number(val))} />
                  <Bar dataKey="revenue" fill="#641E35" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="luxury-card rounded-2xl p-5 lg:col-span-5">
          <h2 className="font-display mb-3 text-2xl font-bold text-charcoal">Studio Tools</h2>
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <ToolTile to="/vendor/bookings" icon={<CalendarCheck className="h-4 w-4" />} title="Booking Requests" desc="Accept, reject, update status" />
            <ToolTile to="/vendor/quotations" icon={<FileText className="h-4 w-4" />} title="Quotations" desc="Prepare itemized quotes" />
            <ToolTile to="/vendor/packages" icon={<Package className="h-4 w-4" />} title="Services & Packages" desc="Manage pricing tiers" />
            <ToolTile to="/vendor/portfolio" icon={<Image className="h-4 w-4" />} title="Portfolio Gallery" desc="Upload & set cover" />
            <ToolTile to="/vendor/availability" icon={<Calendar className="h-4 w-4" />} title="Availability" desc="Block or open dates" />
            <ToolTile to="/vendor/messages" icon={<MessageSquare className="h-4 w-4" />} title="Client Messages" desc="Respond to inquiries" />
            <ToolTile to="/vendor/reviews" icon={<Star className="h-4 w-4" />} title="Client Reviews" desc="Post studio replies" />
            <ToolTile to="/vendor/profile" icon={<Settings className="h-4 w-4" />} title="Business Settings" desc="Categories & password" />
          </div>
        </div>
      </div>

      {package_breakdown.length > 0 && (
        <div className="luxury-card mt-6 rounded-2xl p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-2xl font-bold text-charcoal">Package Booking Breakdown</h2>
            <span className="text-xs text-charcoal-500">Active & Completed Reservations</span>
          </div>
          <div className="space-y-3">
            {package_breakdown.map((pkg, idx) => (
              <div key={`${pkg.package_id ?? 'custom'}-${idx}`} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-charcoal">{pkg.package_name}</span>
                  <span className="text-charcoal-600">
                    {pkg.bookings_count} booking{pkg.bookings_count === 1 ? '' : 's'} • {formatCurrency(pkg.revenue)}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-ivory-200">
                  <div
                    className="h-full rounded-full bg-burgundy transition-all"
                    style={{ width: `${Math.max(6, Math.round((pkg.revenue / maxPkgRevenue) * 100))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ label, value, sub, icon }: { label: string; value: string; sub?: string; icon: React.ReactNode }) {
  return (
    <div className="luxury-card rounded-xl p-4">
      <div className="flex items-center justify-between text-[11px] font-medium text-charcoal-500">
        <span>{label}</span>
        {icon}
      </div>
      <p className="font-display mt-2 text-2xl font-bold text-charcoal">{value}</p>
      {sub && <p className="text-[11px] text-charcoal-400">{sub}</p>}
    </div>
  );
}

function ToolTile({ to, icon, title, desc }: { to: string; icon: React.ReactNode; title: string; desc: string }) {
  return (
    <Link to={to} className="rounded-xl border border-ivory-200 bg-ivory p-3 hover:border-burgundy/40 transition-colors">
      <div className="mb-1.5 text-burgundy">{icon}</div>
      <p className="font-semibold text-charcoal">{title}</p>
      <p className="text-[11px] text-charcoal-500">{desc}</p>
    </Link>
  );
}
