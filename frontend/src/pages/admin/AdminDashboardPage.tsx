import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  CalendarCheck,
  CheckCircle2,
  Compass,
  DollarSign,
  Settings,
  ShieldCheck,
  Store,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api, formatCurrency } from '../../api/client';
import { UserSummary } from '../../types';

export function AdminDashboardPage() {
  const [data, setData] = useState<{
    stats: {
      total_users: number;
      total_customers: number;
      active_vendors: number;
      pending_vendor_approvals: number;
      total_bookings: number;
      booking_conversion_rate: number;
      platform_revenue_simulation: number;
      commission_rate_pct: number;
      simulated_commission_revenue: number;
      open_reports: number;
    };
    popular_categories: Array<{ name: string; vendors: number }>;
    booking_trends: Array<{ month: string; bookings: number; revenue: number }>;
    booking_status_breakdown: Array<{ status: string; count: number }>;
    recent_registrations: UserSummary[];
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get<any>('/admin/dashboard')
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="h-72 animate-pulse rounded-2xl bg-ivory-200" />
      </div>
    );
  }

  const { stats, popular_categories, booking_trends, booking_status_breakdown, recent_registrations } = data;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-[#e4d7c3] pb-5">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-burgundy">
            <ShieldCheck className="h-3.5 w-3.5" /> Marketplace Governance
          </span>
          <h1 className="font-display mt-1 text-3xl font-bold text-charcoal">
            Administrator Dashboard
          </h1>
          <p className="mt-1 text-sm text-charcoal-600">
            Real-time platform metrics calculated directly from SQLite database records.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 text-xs">
          <Link to="/admin/vendors" className="btn-primary">
            Pending Approvals ({stats.pending_vendor_approvals})
          </Link>
          <Link to="/admin/moderation" className="btn-secondary">
            Reports ({stats.open_reports})
          </Link>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <AdminKpi label="Total Users" value={String(stats.total_users)} sub={`${stats.total_customers} customers`} icon={<Users className="h-4 w-4 text-burgundy" />} />
        <AdminKpi label="Active Vendors" value={String(stats.active_vendors)} sub={`${stats.pending_vendor_approvals} pending`} icon={<Store className="h-4 w-4 text-forest" />} />
        <AdminKpi label="Total Bookings" value={String(stats.total_bookings)} sub={`${stats.booking_conversion_rate}% conversion rate`} icon={<CalendarCheck className="h-4 w-4 text-gold-600" />} />
        <AdminKpi
          label="Revenue Simulation"
          value={formatCurrency(stats.platform_revenue_simulation)}
          sub={`Est. fee (${stats.commission_rate_pct}%): ${formatCurrency(stats.simulated_commission_revenue)}`}
          icon={<DollarSign className="h-4 w-4 text-burgundy" />}
        />
      </div>

      {/* Navigation Shortcuts */}
      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6 text-xs">
        <AdminNavCard to="/admin/vendors" icon={<Store className="h-4 w-4" />} title="Vendors" />
        <AdminNavCard to="/admin/customers" icon={<Users className="h-4 w-4" />} title="Customers" />
        <AdminNavCard to="/admin/categories" icon={<Compass className="h-4 w-4" />} title="Categories" />
        <AdminNavCard to="/admin/bookings" icon={<CalendarCheck className="h-4 w-4" />} title="Bookings" />
        <AdminNavCard to="/admin/moderation" icon={<AlertTriangle className="h-4 w-4" />} title="Moderation" />
        <AdminNavCard to="/admin/settings" icon={<Settings className="h-4 w-4" />} title="Settings" />
      </div>

      {/* Charts */}
      <div className="mt-7 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="luxury-card rounded-2xl p-5">
          <h2 className="font-display mb-3 flex items-center gap-2 text-2xl font-bold text-charcoal">
            <Activity className="h-4 w-4 text-burgundy" /> Booking Trends
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={booking_trends}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5d9c6" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Line type="monotone" dataKey="bookings" stroke="#641E35" strokeWidth={2.5} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="luxury-card rounded-2xl p-5">
          <h2 className="font-display mb-3 flex items-center gap-2 text-2xl font-bold text-charcoal">
            <CheckCircle2 className="h-4 w-4 text-forest" /> Popular Categories
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={popular_categories} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#e5d9c6" />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="name" width={135} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="vendors" fill="#28483B" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Booking Status Breakdown */}
      <div className="luxury-card mt-6 rounded-2xl p-5">
        <h2 className="font-display mb-3 text-2xl font-bold text-charcoal">Booking Pipeline Breakdown</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
          {(booking_status_breakdown || []).map((row) => (
            <div key={row.status} className="rounded-xl border border-ivory-200 bg-ivory p-3 text-center">
              <p className="font-display text-2xl font-bold text-burgundy">{row.count}</p>
              <p className="mt-0.5 text-[11px] font-medium text-charcoal-600">{row.status}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Recent Registrations */}
      <div className="luxury-card mt-7 overflow-hidden rounded-2xl">
        <div className="border-b border-ivory-200 px-5 py-4">
          <h2 className="font-display text-2xl font-bold text-charcoal">Recent Registrations</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-ivory-50 text-charcoal-500">
              <tr>
                <th className="px-4 py-3 font-semibold">Name</th>
                <th className="px-4 py-3 font-semibold">Email</th>
                <th className="px-4 py-3 font-semibold">Role</th>
                <th className="px-4 py-3 font-semibold">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ivory-200">
              {recent_registrations.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-3 font-medium text-charcoal">{u.full_name}</td>
                  <td className="px-4 py-3 text-charcoal-600">{u.email}</td>
                  <td className="px-4 py-3 capitalize font-semibold text-burgundy">{u.role}</td>
                  <td className="px-4 py-3 text-charcoal-500">{new Date(u.created_at).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function AdminKpi({ label, value, sub, icon }: { label: string; value: string; sub: string; icon: React.ReactNode }) {
  return (
    <div className="luxury-card rounded-xl p-4">
      <div className="flex items-center justify-between text-xs text-charcoal-500">
        <span>{label}</span>
        {icon}
      </div>
      <p className="font-display mt-2 text-3xl font-bold text-charcoal">{value}</p>
      <p className="mt-0.5 text-[11px] text-charcoal-400">{sub}</p>
    </div>
  );
}

function AdminNavCard({ to, icon, title }: { to: string; icon: React.ReactNode; title: string }) {
  return (
    <Link to={to} className="luxury-card flex items-center gap-2 rounded-xl p-3 font-semibold text-charcoal hover:border-burgundy/40 hover:text-burgundy">
      <span className="text-burgundy">{icon}</span>
      <span>{title}</span>
    </Link>
  );
}
