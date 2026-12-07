import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarCheck,
  CalendarClock,
  CreditCard,
  Download,
  History,
  Printer,
  Search,
  Star,
  X,
  XCircle,
} from 'lucide-react';
import { api, formatCurrency } from '../api/client';
import { Booking } from '../types';
import { StatusBadge } from '../components/StatusBadge';
import { EmptyState } from '../components/EmptyState';
import { ConfirmModal } from '../components/ConfirmModal';
import { useMarketplace } from '../context/MarketplaceContext';

const STATUS_TABS = ['All', 'Requested', 'Quotation Sent', 'Confirmed', 'Completed', 'Cancelled'];

export function MyBookingsPage() {
  const { notify } = useMarketplace();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'newest' | 'soonest' | 'highest'>('newest');
  const [upcomingOnly, setUpcomingOnly] = useState(false);
  const [loading, setLoading] = useState(true);

  const [detailBooking, setDetailBooking] = useState<Booking | null>(null);
  const [invoiceBooking, setInvoiceBooking] = useState<Booking | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [rescheduleTarget, setRescheduleTarget] = useState<Booking | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleReason, setRescheduleReason] = useState('');
  const [reviewTarget, setReviewTarget] = useState<Booking | null>(null);
  const [rating, setRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadBookings = () => {
    setLoading(true);
    const param = statusFilter !== 'All' ? `?status=${encodeURIComponent(statusFilter)}` : '';
    api
      .get<Booking[]>(`/bookings/my${param}`)
      .then(setBookings)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadBookings();
  }, [statusFilter]);

  const handleCancelBooking = async () => {
    if (!cancelTarget || cancelReason.trim().length < 3) {
      notify('Please enter a cancellation reason (at least 3 characters).', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await api.post(`/bookings/${cancelTarget.id}/cancel`, { reason: cancelReason });
      notify(`Booking ${cancelTarget.booking_code} cancelled.`, 'info');
      setCancelTarget(null);
      setCancelReason('');
      setDetailBooking(null);
      loadBookings();
    } catch (err: any) {
      notify(err.message || 'Cancellation failed.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSimulatePayment = async (booking: Booking, paymentType: 'deposit_simulated' | 'paid_simulated') => {
    setSubmitting(true);
    try {
      const updated = await api.post<Booking>(`/bookings/${booking.id}/simulate-payment`, {
        payment_type: paymentType,
      });
      notify('Local demo payment simulation recorded (no real money transferred).', 'success');
      setDetailBooking(updated);
      loadBookings();
    } catch (err: any) {
      notify(err.message || 'Simulation failed.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRescheduleBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rescheduleTarget || !rescheduleDate) {
      notify('Please pick a new future event date.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await api.patch(`/bookings/${rescheduleTarget.id}/reschedule`, {
        new_event_date: rescheduleDate,
        reason: rescheduleReason.trim() || undefined,
      });
      notify(`Booking ${rescheduleTarget.booking_code} rescheduled to ${rescheduleDate}.`, 'success');
      setRescheduleTarget(null);
      setRescheduleDate('');
      setRescheduleReason('');
      loadBookings();
    } catch (err: any) {
      notify(err.message || 'Could not reschedule booking.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewTarget) return;
    setSubmitting(true);
    try {
      await api.post('/reviews', {
        booking_id: reviewTarget.id,
        rating,
        title: reviewTitle,
        comment: reviewComment,
      });
      notify('Thank you! Your verified review has been published.', 'success');
      setReviewTarget(null);
      setReviewTitle('');
      setReviewComment('');
      loadBookings();
    } catch (err: any) {
      notify(err.message || 'Could not submit review.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-[#e4d7c3] pb-5">
        <div>
          <span className="text-xs font-semibold uppercase tracking-widest text-burgundy">
            Reservations & Milestones
          </span>
          <h1 className="font-display mt-1 text-3xl font-bold text-charcoal">My Bookings</h1>
          <p className="mt-1 text-sm text-charcoal-600">
            Track status history, inspect packages, run local demo payment simulations, or review completed events.
          </p>
        </div>
        <button
          type="button"
          onClick={() => api.downloadCsv('/bookings/export/csv', 'my_eventsphere_bookings.csv')}
          className="btn-secondary text-xs"
        >
          <Download className="h-3.5 w-3.5" /> Export CSV
        </button>
      </div>

      {/* Tabs & Search */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                statusFilter === tab
                  ? 'border-burgundy bg-burgundy text-ivory-50'
                  : 'border-[#dfd2be] bg-ivory-50 text-charcoal-600 hover:border-burgundy/40'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <label className="flex cursor-pointer items-center gap-1.5 text-xs font-medium text-charcoal">
            <input
              type="checkbox"
              checked={upcomingOnly}
              onChange={(e) => setUpcomingOnly(e.target.checked)}
              className="accent-burgundy"
            />
            Upcoming Only
          </label>
          <select
            aria-label="Sort my bookings"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'newest' | 'soonest' | 'highest')}
            className="luxury-input w-44 text-xs"
          >
            <option value="newest">Sort: Newest Created</option>
            <option value="soonest">Soonest Event Date</option>
            <option value="highest">Highest Value</option>
          </select>
          <div className="relative w-full sm:w-56">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-charcoal-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search code, vendor, venue..."
              className="luxury-input pl-8 text-xs"
            />
          </div>
        </div>
      </div>

      {(() => {
        const todayIso = new Date().toISOString().split('T')[0];
        const filteredBookings = bookings
          .filter((b) => {
            if (upcomingOnly && b.event_date < todayIso) return false;
            const term = searchQuery.trim().toLowerCase();
            if (!term) return true;
            return (
              b.booking_code.toLowerCase().includes(term) ||
              b.vendor_name.toLowerCase().includes(term) ||
              b.event_type.toLowerCase().includes(term) ||
              b.event_location.toLowerCase().includes(term)
            );
          })
          .sort((a, b) => {
            if (sortBy === 'soonest') return a.event_date.localeCompare(b.event_date);
            if (sortBy === 'highest') return b.total_amount - a.total_amount;
            return 0;
          });
        if (loading) {
          return (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-28 animate-pulse rounded-xl bg-ivory-200" />
              ))}
            </div>
          );
        }
        if (filteredBookings.length === 0) {
          return (
            <EmptyState
              icon={<CalendarCheck className="h-5 w-5" />}
              title="No bookings in this view"
              description="Explore verified event studios to request a booking or custom quotation."
              action={
                <Link to="/vendors" className="btn-primary text-xs">
                  Explore Studios
                </Link>
              }
            />
          );
        }
        return (
          <div className="space-y-4">
            {filteredBookings.map((b) => (
            <div key={b.id} className="luxury-card rounded-xl p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold tracking-wider text-burgundy">
                      {b.booking_code}
                    </span>
                    <StatusBadge status={b.status} />
                    {b.is_sample_data && (
                      <span className="rounded bg-ivory-200 px-2 py-0.5 text-[10px] text-charcoal-500">
                        Sample Record
                      </span>
                    )}
                  </div>
                  <h2 className="font-display text-2xl font-bold text-charcoal">
                    <Link to={`/vendors/${b.vendor_id}`} className="hover:text-burgundy">
                      {b.vendor_name}
                    </Link>
                  </h2>
                  <p className="text-xs text-charcoal-600">
                    <strong>{b.event_type}</strong> • {b.event_date} • {b.event_location} • {b.guest_count} guests
                  </p>
                  {b.package_name && (
                    <p className="text-xs text-forest font-medium">Package: {b.package_name}</p>
                  )}
                </div>

                <div className="text-right">
                  <span className="block text-[11px] uppercase text-charcoal-400">Booking Value</span>
                  <span className="font-display text-2xl font-bold text-burgundy">
                    {formatCurrency(b.total_amount)}
                  </span>
                  <p className="mt-0.5 text-[11px] text-charcoal-500">
                    Demo Payment: <strong className="capitalize">{b.payment_simulation_status.replace('_', ' ')}</strong>
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-ivory-200 pt-3">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setDetailBooking(b)}
                    className="btn-secondary px-3 py-1.5 text-xs"
                  >
                    <History className="h-3.5 w-3.5" /> Details & Timeline
                  </button>
                  <button
                    type="button"
                    onClick={() => api.downloadFile(`/bookings/${b.id}/pdf`, `${b.booking_code}.pdf`)}
                    className="btn-secondary px-3 py-1.5 text-xs"
                  >
                    <Download className="h-3.5 w-3.5" /> Summary PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => api.downloadFile(`/bookings/${b.id}/ics`, `${b.booking_code}.ics`)}
                    className="btn-secondary px-3 py-1.5 text-xs"
                  >
                    <CalendarCheck className="h-3.5 w-3.5" /> Calendar (.ics)
                  </button>
                  <button
                    type="button"
                    onClick={() => setInvoiceBooking(b)}
                    className="btn-secondary px-3 py-1.5 text-xs"
                  >
                    <Printer className="h-3.5 w-3.5" /> Print Receipt
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {['Confirmed', 'In Progress', 'Completed'].includes(b.status) && !b.has_review && (
                    <button
                      type="button"
                      onClick={() => setReviewTarget(b)}
                      className="btn-forest px-3 py-1.5 text-xs"
                    >
                      <Star className="h-3.5 w-3.5" /> Write Review
                    </button>
                  )}
                  {!['Completed', 'Cancelled', 'Rejected'].includes(b.status) && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setRescheduleTarget(b);
                          setRescheduleDate(b.event_date);
                          setRescheduleReason('');
                        }}
                        className="btn-secondary px-3 py-1.5 text-xs"
                      >
                        <CalendarClock className="h-3.5 w-3.5" /> Reschedule
                      </button>
                      <button
                        type="button"
                        onClick={() => setCancelTarget(b)}
                        className="inline-flex items-center gap-1 rounded-lg border border-burgundy-200 bg-burgundy-50 px-3 py-1.5 text-xs font-medium text-burgundy hover:bg-burgundy-100"
                      >
                        <XCircle className="h-3.5 w-3.5" /> Cancel Booking
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
            ))}
          </div>
        );
      })()}

      {/* Detail & Demo Payment Simulation Modal */}
      {detailBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/55 p-4 backdrop-blur-sm">
          <div className="luxury-card max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl p-6 shadow-elevated">
            <div className="flex items-start justify-between border-b border-ivory-200 pb-3">
              <div>
                <span className="text-xs font-bold text-burgundy">{detailBooking.booking_code}</span>
                <h3 className="font-display text-2xl font-bold text-charcoal">
                  {detailBooking.vendor_name}
                </h3>
              </div>
              <button type="button" onClick={() => setDetailBooking(null)}>
                <X className="h-5 w-5 text-charcoal-500" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2 rounded-xl bg-ivory p-3">
                <div><span className="text-charcoal-400">Event:</span> <strong>{detailBooking.event_type}</strong></div>
                <div><span className="text-charcoal-400">Date:</span> <strong>{detailBooking.event_date}</strong></div>
                <div><span className="text-charcoal-400">Venue:</span> <strong>{detailBooking.event_location}</strong></div>
                <div><span className="text-charcoal-400">Guests:</span> <strong>{detailBooking.guest_count}</strong></div>
              </div>

              {detailBooking.additional_requirements && (
                <div className="rounded-lg border border-ivory-200 p-3">
                  <span className="block font-semibold text-charcoal">Requirements</span>
                  <p className="mt-1 text-charcoal-600">{detailBooking.additional_requirements}</p>
                </div>
              )}

              {['Confirmed', 'In Progress', 'Completed'].includes(detailBooking.status) && (
                <div className="rounded-xl border border-gold-300 bg-gold-50 p-3.5">
                  <div className="flex items-center gap-2 font-semibold text-charcoal">
                    <CreditCard className="h-4 w-4 text-burgundy" />
                    Local Demo Payment Simulation (No Real Money Transferred)
                  </div>
                  <p className="mt-1 text-[11px] text-charcoal-600">
                    Current Demo Status: <strong className="capitalize">{detailBooking.payment_simulation_status.replace('_', ' ')}</strong>
                  </p>
                  {detailBooking.payment_simulation_status !== 'paid_simulated' && (
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {detailBooking.payment_simulation_status === 'unpaid' && (
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => handleSimulatePayment(detailBooking, 'deposit_simulated')}
                          className="btn-secondary px-3 py-1 text-[11px]"
                        >
                          Simulate 30% Deposit
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => handleSimulatePayment(detailBooking, 'paid_simulated')}
                        className="btn-forest px-3 py-1 text-[11px]"
                      >
                        Simulate Full Payment
                      </button>
                    </div>
                  )}
                </div>
              )}

              <div>
                <h4 className="mb-2 font-bold uppercase tracking-wider text-charcoal-500">
                  Booking Status History
                </h4>
                <div className="space-y-2 border-l-2 border-gold-300 pl-3">
                  {detailBooking.status_history.map((h, idx) => (
                    <div key={idx} className="text-xs">
                      <span className="font-semibold text-burgundy">{h.status}</span>{' '}
                      <span className="text-[11px] text-charcoal-400">({h.timestamp})</span>
                      <p className="text-charcoal-600">{h.note}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Cancel Confirm Modal */}
      <ConfirmModal
        open={Boolean(cancelTarget)}
        title={`Cancel ${cancelTarget?.booking_code}?`}
        message="Cancelling releases the reserved date on the studio's calendar. Please share a brief reason."
        confirmLabel="Confirm Cancellation"
        danger
        loading={submitting}
        onConfirm={handleCancelBooking}
        onCancel={() => setCancelTarget(null)}
      >
        <textarea
          rows={3}
          value={cancelReason}
          onChange={(e) => setCancelReason(e.target.value)}
          placeholder="Reason for cancellation..."
          className="luxury-input text-xs"
        />
      </ConfirmModal>

      {/* Reschedule Modal */}
      {rescheduleTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/55 p-4 backdrop-blur-sm">
          <div className="luxury-card w-full max-w-md rounded-2xl p-6 shadow-elevated">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-burgundy">
                  {rescheduleTarget.booking_code}
                </span>
                <h3 className="font-display text-2xl font-bold text-charcoal">
                  Reschedule Event Date
                </h3>
              </div>
              <button type="button" onClick={() => setRescheduleTarget(null)}>
                <X className="h-4 w-4 text-charcoal-500" />
              </button>
            </div>
            <form onSubmit={handleRescheduleBooking} className="space-y-3">
              <p className="text-xs text-charcoal-500">
                Current date for <strong>{rescheduleTarget.vendor_name}</strong>: {rescheduleTarget.event_date}.
              </p>
              <div>
                <label className="mb-1 block text-xs font-medium">New Future Event Date *</label>
                <input
                  type="date"
                  required
                  min={new Date().toISOString().split('T')[0]}
                  value={rescheduleDate}
                  onChange={(e) => setRescheduleDate(e.target.value)}
                  className="luxury-input"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Note for Vendor (optional)</label>
                <textarea
                  rows={2}
                  value={rescheduleReason}
                  onChange={(e) => setRescheduleReason(e.target.value)}
                  placeholder="Venue shift or family calendar adjustment..."
                  className="luxury-input"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setRescheduleTarget(null)} className="btn-secondary">
                  Keep Current Date
                </button>
                <button type="submit" disabled={submitting} className="btn-primary">
                  {submitting ? 'Rescheduling...' : 'Confirm New Date'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Write Review Modal */}
      {reviewTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/55 p-4 backdrop-blur-sm">
          <div className="luxury-card w-full max-w-md rounded-2xl p-6 shadow-elevated">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-display text-2xl font-bold text-charcoal">
                Review {reviewTarget.vendor_name}
              </h3>
              <button type="button" onClick={() => setReviewTarget(null)}>
                <X className="h-4 w-4 text-charcoal-500" />
              </button>
            </div>
            <form onSubmit={handleSubmitReview} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium">Rating *</label>
                <div className="flex gap-1.5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setRating(n)}
                      className={`rounded-lg border px-3 py-1.5 text-sm font-bold ${
                        rating >= n
                          ? 'border-gold bg-gold-100 text-burgundy'
                          : 'border-ivory-300 text-charcoal-400'
                      }`}
                    >
                      {n}★
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Headline</label>
                <input type="text" value={reviewTitle} onChange={(e) => setReviewTitle(e.target.value)} className="luxury-input" placeholder="e.g. Flawless execution" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Your Experience *</label>
                <textarea required minLength={5} rows={3} value={reviewComment} onChange={(e) => setReviewComment(e.target.value)} className="luxury-input" placeholder="Share details about professionalism, quality, and delivery..." />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setReviewTarget(null)} className="btn-secondary">Cancel</button>
                <button type="submit" disabled={submitting} className="btn-primary">
                  {submitting ? 'Publishing...' : 'Publish Review'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Printable Invoice / Receipt Modal */}
      {invoiceBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/55 p-4 backdrop-blur-sm">
          <div className="luxury-card print-sheet max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl p-6 shadow-elevated">
            <div className="flex items-start justify-between border-b border-[#dfd2be] pb-4">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-widest text-burgundy">
                  EventSphere Celebration Receipt
                </span>
                <h3 className="font-display text-2xl font-bold text-charcoal">
                  Invoice • {invoiceBooking.booking_code}
                </h3>
                <p className="text-xs text-charcoal-500">
                  Demo Simulation Status:{' '}
                  <strong className="capitalize">
                    {invoiceBooking.payment_simulation_status.replace('_', ' ')}
                  </strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInvoiceBooking(null)}
                className="no-print text-charcoal-400 hover:text-charcoal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 rounded-xl bg-ivory p-4 text-xs sm:grid-cols-2">
              <div>
                <span className="block text-[10px] font-bold uppercase tracking-wider text-charcoal-400">
                  Studio / Service Provider
                </span>
                <strong className="text-sm text-charcoal">{invoiceBooking.vendor_name}</strong>
                {invoiceBooking.vendor_city && <p className="text-charcoal-500">{invoiceBooking.vendor_city}</p>}
              </div>
              <div>
                <span className="block text-[10px] font-bold uppercase tracking-wider text-charcoal-400">
                  Client & Celebration
                </span>
                <strong className="text-sm text-charcoal">{invoiceBooking.customer_name}</strong>
                <p className="text-charcoal-500">
                  {invoiceBooking.event_type} • {invoiceBooking.event_date} • {invoiceBooking.guest_count} guests
                </p>
                <p className="text-charcoal-500">{invoiceBooking.event_location}</p>
              </div>
            </div>

            <div className="mt-4 overflow-hidden rounded-xl border border-ivory-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-ivory-200/70 text-[11px] uppercase tracking-wider text-charcoal-600">
                  <tr>
                    <th className="px-3.5 py-2">Item / Service</th>
                    <th className="px-3.5 py-2 text-right">Qty</th>
                    <th className="px-3.5 py-2 text-right">Unit Price</th>
                    <th className="px-3.5 py-2 text-right">Line Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ivory-200">
                  {invoiceBooking.items.length > 0 ? (
                    invoiceBooking.items.map((it) => (
                      <tr key={it.id}>
                        <td className="px-3.5 py-2.5 font-medium text-charcoal">{it.title}</td>
                        <td className="px-3.5 py-2.5 text-right">{it.quantity}</td>
                        <td className="px-3.5 py-2.5 text-right">{formatCurrency(it.unit_price)}</td>
                        <td className="px-3.5 py-2.5 text-right font-semibold">{formatCurrency(it.total_price)}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td className="px-3.5 py-2.5 font-medium text-charcoal">
                        {invoiceBooking.package_name || `${invoiceBooking.event_type} Celebration Package`}
                      </td>
                      <td className="px-3.5 py-2.5 text-right">1</td>
                      <td className="px-3.5 py-2.5 text-right">{formatCurrency(invoiceBooking.total_amount)}</td>
                      <td className="px-3.5 py-2.5 text-right font-semibold">{formatCurrency(invoiceBooking.total_amount)}</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-[#dfd2be] pt-4">
              <p className="text-[11px] text-charcoal-500">
                Local SQLite marketplace receipt — no real external charge processed.
              </p>
              <div className="text-right">
                <span className="block text-[11px] uppercase text-charcoal-400">Total Amount</span>
                <span className="font-display text-2xl font-bold text-burgundy">
                  {formatCurrency(invoiceBooking.total_amount)}
                </span>
              </div>
            </div>

            <div className="no-print mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setInvoiceBooking(null)} className="btn-secondary text-xs">
                Close
              </button>
              <button type="button" onClick={() => window.print()} className="btn-primary text-xs">
                <Printer className="h-3.5 w-3.5" /> Print / Save as PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
