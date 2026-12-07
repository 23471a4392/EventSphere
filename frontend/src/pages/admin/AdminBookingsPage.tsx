import React, { useEffect, useState } from 'react';
import { Download, Eye, Search, X } from 'lucide-react';
import { api, formatCurrency } from '../../api/client';
import { Booking } from '../../types';
import { StatusBadge } from '../../components/StatusBadge';

export function AdminBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [statusCounts, setStatusCounts] = useState<Record<string, number>>({});
  const [status, setStatus] = useState('All');
  const [q, setQ] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), limit: '20' });
    if (status !== 'All') params.set('status', status);
    if (q.trim()) params.set('q', q.trim());
    if (dateFrom) params.set('date_from', dateFrom);
    if (dateTo) params.set('date_to', dateTo);
    api
      .get<{ items: Booking[]; total_pages: number; status_counts?: Record<string, number> }>(
        `/admin/bookings?${params.toString()}`
      )
      .then((res) => {
        setBookings(res.items);
        setTotalPages(res.total_pages);
        if (res.status_counts) setStatusCounts(res.status_counts);
      })
      .finally(() => setLoading(false));
  }, [status, q, dateFrom, dateTo, page]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-[#e4d7c3] pb-5">
        <div>
          <span className="text-xs font-semibold uppercase tracking-widest text-burgundy">
            Reservation Monitor
          </span>
          <h1 className="font-display mt-1 text-3xl font-bold text-charcoal">All Platform Bookings</h1>
        </div>
        <button
          type="button"
          onClick={() => api.downloadCsv('/bookings/export/csv', 'all_eventsphere_bookings.csv')}
          className="btn-secondary text-xs"
        >
          <Download className="h-3.5 w-3.5" /> Export Bookings CSV
        </button>
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {['All', 'Requested', 'Quotation Sent', 'Confirmed', 'Completed', 'Cancelled', 'Rejected'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => { setStatus(st); setPage(1); }}
              className={`rounded-full border px-3 py-1 text-xs font-medium ${
                status === st ? 'border-burgundy bg-burgundy text-ivory-50' : 'border-[#dfd2be] bg-ivory-50'
              }`}
            >
              {st}{statusCounts[st] !== undefined ? ` (${statusCounts[st]})` : ''}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            aria-label="From date"
            value={dateFrom}
            onChange={(e) => { setDateFrom(e.target.value); setPage(1); }}
            className="luxury-input w-36 text-xs"
          />
          <input
            type="date"
            aria-label="To date"
            value={dateTo}
            onChange={(e) => { setDateTo(e.target.value); setPage(1); }}
            className="luxury-input w-36 text-xs"
          />
          <div className="relative w-56">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-charcoal-400" />
            <input
              type="text"
              value={q}
              onChange={(e) => { setQ(e.target.value); setPage(1); }}
              placeholder="Code, event type, venue..."
              className="luxury-input pl-8 text-xs"
            />
          </div>
        </div>
      </div>

      <div className="luxury-card overflow-x-auto rounded-2xl">
        <table className="w-full min-w-[780px] text-left text-xs">
          <thead className="border-b border-ivory-200 bg-ivory-50 text-charcoal-500">
            <tr>
              <th className="px-4 py-3 font-semibold">Code</th>
              <th className="px-4 py-3 font-semibold">Customer</th>
              <th className="px-4 py-3 font-semibold">Vendor</th>
              <th className="px-4 py-3 font-semibold">Event & Date</th>
              <th className="px-4 py-3 font-semibold">Amount</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold text-right">Inspect</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ivory-200">
            {loading ? (
              <tr><td colSpan={7} className="p-6 text-center text-charcoal-400">Loading...</td></tr>
            ) : bookings.length === 0 ? (
              <tr><td colSpan={7} className="p-6 text-center text-charcoal-400">No bookings found.</td></tr>
            ) : (
              bookings.map((b) => (
                <tr key={b.id}>
                  <td className="px-4 py-3 font-bold text-burgundy">{b.booking_code}</td>
                  <td className="px-4 py-3">{b.customer_name}</td>
                  <td className="px-4 py-3 font-medium">{b.vendor_name}</td>
                  <td className="px-4 py-3">
                    {b.event_type} <span className="text-charcoal-400">({b.event_date})</span>
                  </td>
                  <td className="px-4 py-3 font-semibold">{formatCurrency(b.total_amount)}</td>
                  <td className="px-4 py-3"><StatusBadge status={b.status} /></td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => setSelectedBooking(b)}
                      className="btn-secondary inline-flex items-center gap-1 px-2.5 py-1 text-[11px]"
                    >
                      <Eye className="h-3 w-3" /> Details
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {selectedBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/55 p-4 backdrop-blur-sm">
          <div className="luxury-card w-full max-w-lg rounded-2xl p-6 shadow-elevated">
            <div className="flex items-start justify-between border-b border-ivory-200 pb-3">
              <div>
                <span className="text-xs font-bold text-burgundy">{selectedBooking.booking_code}</span>
                <h3 className="font-display text-2xl font-bold text-charcoal">{selectedBooking.vendor_name}</h3>
              </div>
              <button type="button" onClick={() => setSelectedBooking(null)}>
                <X className="h-4 w-4 text-charcoal-500" />
              </button>
            </div>
            <div className="mt-4 space-y-2.5 text-xs">
              <div className="grid grid-cols-2 gap-2 rounded-xl bg-ivory p-3">
                <div><span className="text-charcoal-400">Customer:</span> <strong>{selectedBooking.customer_name}</strong></div>
                <div><span className="text-charcoal-400">Email:</span> <strong>{selectedBooking.customer_email}</strong></div>
                <div><span className="text-charcoal-400">Date:</span> <strong>{selectedBooking.event_date}</strong></div>
                <div><span className="text-charcoal-400">Guests:</span> <strong>{selectedBooking.guest_count}</strong></div>
                <div className="col-span-2"><span className="text-charcoal-400">Venue:</span> <strong>{selectedBooking.event_location}</strong></div>
              </div>
              <p className="text-charcoal-600">
                Payment Simulation: <strong className="capitalize">{selectedBooking.payment_simulation_status.replace('_', ' ')}</strong> • Total: <strong>{formatCurrency(selectedBooking.total_amount)}</strong>
              </p>
            </div>
          </div>
        </div>
      )}

      {totalPages > 1 && (
        <div className="mt-4 flex justify-center gap-2 text-xs">
          <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="btn-secondary px-3 py-1">Prev</button>
          <span className="py-1">Page {page} of {totalPages}</span>
          <button type="button" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} className="btn-secondary px-3 py-1">Next</button>
        </div>
      )}
    </div>
  );
}
