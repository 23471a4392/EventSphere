import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarCheck, Check, Download, FileText, History, Mail, MessageSquarePlus, Phone, Search, X, XCircle } from 'lucide-react';
import { api, formatCurrency } from '../../api/client';
import { Booking } from '../../types';
import { StatusBadge } from '../../components/StatusBadge';
import { EmptyState } from '../../components/EmptyState';
import { useMarketplace } from '../../context/MarketplaceContext';

const TABS = ['All', 'Requested', 'Under Review', 'Quotation Sent', 'Confirmed', 'In Progress', 'Completed', 'Cancelled', 'Rejected'];

export function VendorBookingsPage() {
  const { notify } = useMarketplace();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [upcomingOnly, setUpcomingOnly] = useState(false);
  const [loading, setLoading] = useState(true);

  const [detailTarget, setDetailTarget] = useState<Booking | null>(null);
  const [noteTarget, setNoteTarget] = useState<Booking | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [savingNote, setSavingNote] = useState(false);
  const [rejectTarget, setRejectTarget] = useState<Booking | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const loadBookings = () => {
    setLoading(true);
    const param = statusFilter !== 'All' ? `?status=${encodeURIComponent(statusFilter)}` : '';
    api
      .get<Booking[]>(`/bookings/vendor${param}`)
      .then(setBookings)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadBookings();
  }, [statusFilter]);

  const updateStatus = async (bookingId: number, status: string, note?: string, rejection_reason?: string) => {
    setUpdatingId(bookingId);
    try {
      await api.patch(`/bookings/${bookingId}/status`, { status, note, rejection_reason });
      notify(`Booking updated to ${status}.`, 'success');
      setRejectTarget(null);
      setRejectReason('');
      loadBookings();
    } catch (err: any) {
      notify(err.message || 'Status update failed.', 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  const submitCoordinationNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTarget || !noteDraft.trim()) return;
    setSavingNote(true);
    try {
      const updated = await api.post<Booking>(`/bookings/${noteTarget.id}/notes`, {
        note: noteDraft.trim(),
      });
      setBookings((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
      notify('Coordination note added to booking timeline.', 'success');
      setNoteTarget(null);
      setNoteDraft('');
    } catch (err: any) {
      notify(err.message || 'Could not save coordination note.', 'error');
    } finally {
      setSavingNote(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-[#e4d7c3] pb-5">
        <div>
          <span className="text-xs font-semibold uppercase tracking-widest text-burgundy">
            Studio Pipeline
          </span>
          <h1 className="font-display mt-1 text-3xl font-bold text-charcoal">
            Booking Requests & Events
          </h1>
          <p className="mt-1 text-sm text-charcoal-600">
            Review client requirements, accept or reject requests, send custom quotes, and update milestones.
          </p>
        </div>
        <button
          type="button"
          onClick={() => api.downloadCsv('/bookings/export/csv', 'vendor_bookings.csv')}
          className="btn-secondary text-xs"
        >
          <Download className="h-3.5 w-3.5" /> Export CSV
        </button>
      </div>

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {TABS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setStatusFilter(t)}
              className={`rounded-full border px-3 py-1 text-xs font-medium ${
                statusFilter === t
                  ? 'border-burgundy bg-burgundy text-ivory-50'
                  : 'border-[#dfd2be] bg-ivory-50 text-charcoal-600'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex cursor-pointer items-center gap-1.5 text-xs font-medium text-charcoal">
            <input
              type="checkbox"
              checked={upcomingOnly}
              onChange={(e) => setUpcomingOnly(e.target.checked)}
              className="accent-burgundy"
            />
            Upcoming Only
          </label>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-charcoal-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search code, client, venue..."
              className="luxury-input pl-8 text-xs"
            />
          </div>
        </div>
      </div>

      {(() => {
        const todayIso = new Date().toISOString().split('T')[0];
        const filteredBookings = bookings.filter((b) => {
          if (upcomingOnly && b.event_date < todayIso) return false;
          const term = searchQuery.trim().toLowerCase();
          if (!term) return true;
          return (
            b.booking_code.toLowerCase().includes(term) ||
            b.customer_name.toLowerCase().includes(term) ||
            b.event_type.toLowerCase().includes(term) ||
            b.event_location.toLowerCase().includes(term)
          );
        });
        if (loading) {
          return (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-32 animate-pulse rounded-xl bg-ivory-200" />
              ))}
            </div>
          );
        }
        if (filteredBookings.length === 0) {
          return (
            <EmptyState
              icon={<CalendarCheck className="h-5 w-5" />}
              title="No bookings found"
              description="Incoming customer booking requests matching this filter will appear here."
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
                    <span className="text-xs font-bold text-burgundy">{b.booking_code}</span>
                    <StatusBadge status={b.status} />
                  </div>
                  <h2 className="font-display text-2xl font-bold text-charcoal">
                    {b.event_type} — {b.customer_name}
                  </h2>
                  <p className="text-xs text-charcoal-600">
                    <strong>Date:</strong> {b.event_date} • <strong>Location:</strong> {b.event_location} •{' '}
                    <strong>Guests:</strong> {b.guest_count}
                  </p>
                  <div className="flex flex-wrap gap-3 pt-1 text-xs text-charcoal-500">
                    <span className="inline-flex items-center gap-1"><Mail className="h-3.5 w-3.5" /> {b.customer_email}</span>
                    {b.customer_phone && <span className="inline-flex items-center gap-1"><Phone className="h-3.5 w-3.5" /> {b.customer_phone}</span>}
                  </div>
                  {b.additional_requirements && (
                    <p className="mt-2 rounded-lg bg-ivory p-2.5 text-xs text-charcoal-700">
                      “{b.additional_requirements}”
                    </p>
                  )}
                </div>

                <div className="text-right">
                  <span className="block text-[11px] uppercase text-charcoal-400">Package / Target</span>
                  <span className="font-display text-2xl font-bold text-burgundy">
                    {formatCurrency(b.total_amount)}
                  </span>
                  <p className="text-[11px] text-charcoal-500">Budget: {formatCurrency(b.budget)}</p>
                </div>
              </div>

              {/* Action Controls */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-ivory-200 pt-3">
                <div className="flex flex-wrap gap-2">
                  {['Requested', 'Under Review'].includes(b.status) && (
                    <>
                      <button
                        type="button"
                        disabled={updatingId === b.id}
                        onClick={() => updateStatus(b.id, 'Confirmed', 'Accepted by studio')}
                        className="btn-forest px-3 py-1.5 text-xs"
                      >
                        <Check className="h-3.5 w-3.5" /> Accept & Confirm
                      </button>
                      <Link
                        to={`/vendor/quotations?booking=${b.id}&customer=${b.customer_id}`}
                        className="btn-secondary px-3 py-1.5 text-xs"
                      >
                        <FileText className="h-3.5 w-3.5" /> Prepare Quotation
                      </Link>
                      <button
                        type="button"
                        onClick={() => setRejectTarget(b)}
                        className="inline-flex items-center gap-1 rounded-lg border border-burgundy-200 bg-burgundy-50 px-3 py-1.5 text-xs font-medium text-burgundy hover:bg-burgundy-100"
                      >
                        <XCircle className="h-3.5 w-3.5" /> Reject
                      </button>
                    </>
                  )}
                  {b.status === 'Confirmed' && (
                    <>
                      <button
                        type="button"
                        disabled={updatingId === b.id}
                        onClick={() => updateStatus(b.id, 'In Progress', 'Event preparation underway')}
                        className="btn-primary px-3 py-1.5 text-xs"
                      >
                        Mark In Progress
                      </button>
                      <button
                        type="button"
                        disabled={updatingId === b.id}
                        onClick={() => updateStatus(b.id, 'Completed', 'Celebration completed')}
                        className="btn-forest px-3 py-1.5 text-xs"
                      >
                        Mark Completed
                      </button>
                    </>
                  )}
                  {b.status === 'In Progress' && (
                    <button
                      type="button"
                      disabled={updatingId === b.id}
                      onClick={() => updateStatus(b.id, 'Completed', 'Celebration completed')}
                      className="btn-forest px-3 py-1.5 text-xs"
                    >
                      Mark Completed
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => api.downloadFile(`/bookings/${b.id}/ics`, `${b.booking_code}.ics`)}
                    className="btn-secondary px-3 py-1.5 text-xs"
                  >
                    <CalendarCheck className="h-3.5 w-3.5" /> .ics
                  </button>
                  <button
                    type="button"
                    onClick={() => api.downloadFile(`/bookings/${b.id}/pdf`, `${b.booking_code}.pdf`)}
                    className="btn-secondary px-3 py-1.5 text-xs"
                  >
                    <Download className="h-3.5 w-3.5" /> PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => setDetailTarget(b)}
                    className="btn-secondary px-3 py-1.5 text-xs"
                  >
                    <History className="h-3.5 w-3.5" /> Timeline
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setNoteTarget(b);
                      setNoteDraft('');
                    }}
                    className="btn-secondary px-3 py-1.5 text-xs"
                  >
                    <MessageSquarePlus className="h-3.5 w-3.5" /> Add Note
                  </button>
                </div>
                <span className="text-[11px] text-charcoal-400">
                  Demo Payment: <strong className="capitalize">{b.payment_simulation_status.replace('_', ' ')}</strong>
                </span>
              </div>
            </div>
            ))}
          </div>
        );
      })()}

      {/* Reject Reason Modal */}
      {rejectTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/55 p-4 backdrop-blur-sm">
          <div className="luxury-card w-full max-w-md rounded-2xl p-6 shadow-elevated">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-display text-2xl font-bold text-charcoal">
                Reject Booking {rejectTarget.booking_code}
              </h3>
              <button type="button" onClick={() => setRejectTarget(null)}>
                <X className="h-4 w-4 text-charcoal-500" />
              </button>
            </div>
            <p className="mb-3 text-xs text-charcoal-600">
              Provide a clear reason to notify {rejectTarget.customer_name}.
            </p>
            <textarea
              rows={3}
              required
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              className="luxury-input"
              placeholder="e.g. Unavailability on requested travel dates or guest capacity mismatch."
            />
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={() => setRejectTarget(null)} className="btn-secondary">
                Cancel
              </button>
              <button
                type="button"
                disabled={rejectReason.trim().length < 3 || updatingId === rejectTarget.id}
                onClick={() => updateStatus(rejectTarget.id, 'Rejected', rejectReason, rejectReason)}
                className="btn-primary"
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Timeline & Details Modal */}
      {detailTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/55 p-4 backdrop-blur-sm">
          <div className="luxury-card max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl p-6 shadow-elevated">
            <div className="flex items-start justify-between border-b border-ivory-200 pb-3">
              <div>
                <span className="text-xs font-bold text-burgundy">{detailTarget.booking_code}</span>
                <h3 className="font-display text-2xl font-bold text-charcoal">
                  {detailTarget.event_type} — {detailTarget.customer_name}
                </h3>
              </div>
              <button type="button" onClick={() => setDetailTarget(null)}>
                <X className="h-4 w-4 text-charcoal-500" />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2 rounded-xl bg-ivory p-3">
                <div><span className="text-charcoal-400">Date:</span> <strong>{detailTarget.event_date}</strong></div>
                <div><span className="text-charcoal-400">Guests:</span> <strong>{detailTarget.guest_count}</strong></div>
                <div className="col-span-2"><span className="text-charcoal-400">Venue:</span> <strong>{detailTarget.event_location}</strong></div>
              </div>
              <div>
                <h4 className="mb-2 font-bold uppercase tracking-wider text-charcoal-500">
                  Booking Timeline
                </h4>
                <div className="space-y-2 border-l-2 border-gold-300 pl-3">
                  {detailTarget.status_history.map((h, idx) => (
                    <div key={idx}>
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

      {/* Coordination Note Modal */}
      {noteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/55 p-4 backdrop-blur-sm">
          <form
            onSubmit={submitCoordinationNote}
            className="luxury-card w-full max-w-md space-y-4 rounded-2xl p-6 shadow-elevated"
          >
            <div className="flex items-center justify-between border-b border-ivory-200 pb-3">
              <h3 className="font-display text-2xl font-bold text-charcoal">
                Add Timeline Note — {noteTarget.booking_code}
              </h3>
              <button type="button" onClick={() => setNoteTarget(null)} aria-label="Close note modal">
                <X className="h-4 w-4 text-charcoal-500" />
              </button>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-charcoal">
                Coordination Note for {noteTarget.customer_name} *
              </label>
              <textarea
                rows={3}
                required
                minLength={2}
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                placeholder="Share setup schedule, venue gate instructions, or milestone checklist update..."
                className="luxury-input text-xs"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setNoteTarget(null)} className="btn-secondary text-xs">
                Cancel
              </button>
              <button type="submit" disabled={savingNote} className="btn-primary text-xs">
                {savingNote ? 'Posting...' : 'Save Note'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
