import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CalendarClock, Copy, Download, FileText, Plus, Search, Send, Trash2, X } from 'lucide-react';
import { api, formatCurrency } from '../../api/client';
import { Booking, Quotation } from '../../types';
import { StatusBadge } from '../../components/StatusBadge';
import { EmptyState } from '../../components/EmptyState';
import { useMarketplace } from '../../context/MarketplaceContext';

interface DraftItem {
  item_name: string;
  description: string;
  item_type: 'service' | 'optional';
  quantity: number;
  unit_price: number;
}

export function VendorQuotationsPage() {
  const [searchParams] = useSearchParams();
  const { notify } = useMarketplace();

  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('All');
  const [searchQ, setSearchQ] = useState('');
  const [modalOpen, setModalOpen] = useState(Boolean(searchParams.get('booking')));

  const visibleQuotations = useMemo(() => {
    const qLower = searchQ.trim().toLowerCase();
    return quotations.filter((item) => {
      if (statusFilter !== 'All' && item.status !== statusFilter) return false;
      if (!qLower) return true;
      return (
        item.quotation_code.toLowerCase().includes(qLower) ||
        item.title.toLowerCase().includes(qLower) ||
        item.customer_name.toLowerCase().includes(qLower)
      );
    });
  }, [quotations, statusFilter, searchQ]);
  const [submitting, setSubmitting] = useState(false);
  const [extendTarget, setExtendTarget] = useState<Quotation | null>(null);
  const [extendDate, setExtendDate] = useState('');
  const [extendNote, setExtendNote] = useState('');
  const [extending, setExtending] = useState(false);

  const openExtendModal = (q: Quotation) => {
    setExtendTarget(q);
    setExtendDate(q.expiry_date || '');
    setExtendNote('');
  };

  const handleExtendSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!extendTarget || !extendDate) return;
    setExtending(true);
    try {
      const updated = await api.patch<Quotation>(`/quotations/${extendTarget.id}/extend`, {
        new_expiry_date: extendDate,
        note: extendNote || undefined,
      });
      setQuotations((prev) => prev.map((q) => (q.id === updated.id ? updated : q)));
      notify('Quotation validity extended and client notified.', 'success');
      setExtendTarget(null);
    } catch (err: any) {
      notify(err.message || 'Could not extend quotation validity.', 'error');
    } finally {
      setExtending(false);
    }
  };

  // Builder form state
  const [bookingId, setBookingId] = useState<string>(searchParams.get('booking') || '');
  const [customerId, setCustomerId] = useState<string>(searchParams.get('customer') || '');
  const [title, setTitle] = useState('Custom Celebration Proposal');
  const [eventType, setEventType] = useState('Wedding');
  const [eventDate, setEventDate] = useState('');
  const [eventLocation, setEventLocation] = useState('');
  const [guestCount, setGuestCount] = useState(200);
  const [discountAmount, setDiscountAmount] = useState(0);
  const [taxRate, setTaxRate] = useState(18);
  const [expiryDate, setExpiryDate] = useState('');
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState<DraftItem[]>([
    { item_name: 'Primary Studio Service', description: 'Full event execution', item_type: 'service', quantity: 1, unit_price: 75000 },
  ]);

  const loadData = () => {
    setLoading(true);
    Promise.all([
      api.get<Quotation[]>('/quotations/vendor'),
      api.get<Booking[]>('/bookings/vendor'),
    ])
      .then(([qs, bks]) => {
        setQuotations(qs);
        setBookings(bks);
        if (bks.length > 0 && !customerId) {
          const target = bks.find((b) => String(b.id) === bookingId) || bks[0];
          setCustomerId(String(target.customer_id));
          setEventType(target.event_type);
          setEventDate(target.event_date);
          setEventLocation(target.event_location);
          setGuestCount(target.guest_count);
        }
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSelectBooking = (bId: string) => {
    setBookingId(bId);
    const b = bookings.find((x) => String(x.id) === bId);
    if (b) {
      setCustomerId(String(b.customer_id));
      setEventType(b.event_type);
      setEventDate(b.event_date);
      setEventLocation(b.event_location);
      setGuestCount(b.guest_count);
      setTitle(`${b.event_type} Custom Proposal (${b.booking_code})`);
    }
  };

  const addItem = (type: 'service' | 'optional') => {
    setItems((prev) => [
      ...prev,
      {
        item_name: type === 'optional' ? 'Optional Add-On' : 'Additional Service',
        description: '',
        item_type: type,
        quantity: 1,
        unit_price: 15000,
      },
    ]);
  };

  const updateItem = (idx: number, patch: Partial<DraftItem>) => {
    setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
  };

  const removeItem = (idx: number) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const subtotal = items
    .filter((i) => i.item_type === 'service')
    .reduce((acc, i) => acc + i.quantity * i.unit_price, 0);
  const taxable = Math.max(0, subtotal - Number(discountAmount || 0));
  const taxAmt = (taxable * Number(taxRate || 0)) / 100;
  const grandTotal = taxable + taxAmt;

  const submitQuotation = async (status: 'Draft' | 'Sent') => {
    if (!customerId) {
      notify('Please select a booking or customer.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await api.post('/quotations', {
        booking_id: bookingId ? Number(bookingId) : null,
        customer_id: Number(customerId),
        title,
        event_type: eventType,
        event_date: eventDate || null,
        event_location: eventLocation || null,
        guest_count: Number(guestCount),
        notes,
        discount_amount: Number(discountAmount || 0),
        tax_rate: Number(taxRate || 0),
        expiry_date: expiryDate || null,
        status,
        items: items.map((i) => ({ ...i, is_selected: i.item_type === 'service' })),
      });
      notify(status === 'Sent' ? 'Quotation sent to client!' : 'Draft quotation saved.', 'success');
      setModalOpen(false);
      loadData();
    } catch (err: any) {
      notify(err.message || 'Could not save quotation.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const sendDraft = async (id: number) => {
    try {
      await api.post(`/quotations/${id}/send`);
      notify('Quotation sent to customer!', 'success');
      loadData();
    } catch (err: any) {
      notify(err.message || 'Failed to send draft.', 'error');
    }
  };

  const cloneQuotation = (q: Quotation) => {
    setBookingId(q.booking_id ? String(q.booking_id) : '');
    setCustomerId(String(q.customer_id));
    setTitle(`${q.title} (Copy)`);
    setEventType(q.event_type);
    setEventDate(q.event_date || '');
    setEventLocation(q.event_location || '');
    setGuestCount(q.guest_count || 200);
    setDiscountAmount(q.discount_amount || 0);
    setTaxRate(q.tax_rate || 18);
    setNotes(q.notes || '');
    setItems(
      q.items.length > 0
        ? q.items.map((it) => ({
            item_name: it.item_name,
            description: it.description || '',
            item_type: it.item_type,
            quantity: it.quantity,
            unit_price: it.unit_price,
          }))
        : [{ item_name: 'Primary Studio Service', description: '', item_type: 'service', quantity: 1, unit_price: 75000 }]
    );
    setModalOpen(true);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-[#e4d7c3] pb-5">
        <div>
          <span className="text-xs font-semibold uppercase tracking-widest text-burgundy">
            Proposal Builder
          </span>
          <h1 className="font-display mt-1 text-3xl font-bold text-charcoal">
            Vendor Quotations
          </h1>
          <p className="mt-1 text-sm text-charcoal-600">
            Build itemized quotes with optional add-ons, discounts, GST/taxes, and expiry dates.
          </p>
        </div>
        <button type="button" onClick={() => setModalOpen(true)} className="btn-primary text-xs">
          <Plus className="h-3.5 w-3.5" /> Prepare New Quotation
        </button>
      </div>

      {!loading && quotations.length > 0 && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {['All', 'Draft', 'Sent', 'Accepted', 'Declined', 'Expired'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-full border px-3 py-1 text-xs font-medium ${
                  statusFilter === st
                    ? 'border-burgundy bg-burgundy text-ivory-50'
                    : 'border-[#dfd2be] bg-ivory-50 text-charcoal-600'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
          <div className="relative w-64">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-charcoal-400" />
            <input
              type="search"
              value={searchQ}
              onChange={(e) => setSearchQ(e.target.value)}
              placeholder="Search code, title, client..."
              className="luxury-input pl-8 text-xs"
            />
          </div>
        </div>
      )}

      {loading ? (
        <div className="h-44 animate-pulse rounded-xl bg-ivory-200" />
      ) : visibleQuotations.length === 0 ? (
        <EmptyState
          icon={<FileText className="h-5 w-5" />}
          title={quotations.length === 0 ? 'No quotations created yet' : 'No matching quotations'}
          description={
            quotations.length === 0
              ? 'Create custom itemized quotations for incoming booking inquiries.'
              : 'Try clearing your filter or search term.'
          }
          action={
            <button type="button" onClick={() => setModalOpen(true)} className="btn-primary text-xs">
              Create Quotation
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {visibleQuotations.map((q) => (
            <div key={q.id} className="luxury-card rounded-xl p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-bold text-burgundy">{q.quotation_code}</span>
                  <h2 className="font-display text-xl font-bold text-charcoal">{q.title}</h2>
                  <p className="text-xs text-charcoal-600">Client: <strong>{q.customer_name}</strong></p>
                </div>
                <StatusBadge status={q.status} />
              </div>

              <div className="mt-3 rounded-lg bg-ivory p-3 text-xs space-y-1">
                <div className="flex justify-between"><span>Base Subtotal</span><span>{formatCurrency(q.subtotal)}</span></div>
                <div className="flex justify-between text-forest"><span>Discount</span><span>-{formatCurrency(q.discount_amount)}</span></div>
                <div className="flex justify-between"><span>Tax ({q.tax_rate}%)</span><span>{formatCurrency(q.tax_amount)}</span></div>
                <div className="flex justify-between border-t border-ivory-200 pt-1 font-bold text-burgundy">
                  <span>Total</span><span>{formatCurrency(q.total_amount)}</span>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between text-xs text-charcoal-500">
                <span>Expiry: {q.expiry_date || 'None'}</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => cloneQuotation(q)}
                    className="btn-secondary px-2.5 py-1 text-xs"
                  >
                    <Copy className="h-3 w-3" /> Clone
                  </button>
                  <button
                    type="button"
                    onClick={() => api.downloadFile(`/quotations/${q.id}/pdf`, `${q.quotation_code}.pdf`)}
                    className="btn-secondary px-2.5 py-1 text-xs"
                  >
                    <Download className="h-3 w-3" /> PDF
                  </button>
                  {q.status !== 'Accepted' && q.status !== 'Declined' && (
                    <button
                      type="button"
                      onClick={() => openExtendModal(q)}
                      className="btn-secondary px-2.5 py-1 text-xs"
                    >
                      <CalendarClock className="h-3 w-3" /> Extend Expiry
                    </button>
                  )}
                  {q.status === 'Draft' && (
                    <button type="button" onClick={() => sendDraft(q.id)} className="btn-forest px-3 py-1 text-xs">
                      <Send className="h-3 w-3" /> Send to Client
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Quotation Builder Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/55 p-4 backdrop-blur-sm">
          <div className="luxury-card max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl p-6 shadow-elevated">
            <div className="mb-4 flex items-center justify-between border-b border-ivory-200 pb-3">
              <h2 className="font-display text-2xl font-bold text-charcoal">Prepare Custom Quotation</h2>
              <button type="button" onClick={() => setModalOpen(false)}>
                <X className="h-5 w-5 text-charcoal-500" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-medium">Link Booking / Client *</label>
                  <select
                    value={bookingId}
                    onChange={(e) => handleSelectBooking(e.target.value)}
                    className="luxury-input"
                  >
                    <option value="">Select booking inquiry...</option>
                    {bookings.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.booking_code} — {b.customer_name} ({b.event_type})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-medium">Proposal Title *</label>
                  <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className="luxury-input" />
                </div>
                <div>
                  <label className="mb-1 block font-medium">Event Type</label>
                  <input type="text" value={eventType} onChange={(e) => setEventType(e.target.value)} className="luxury-input" />
                </div>
                <div>
                  <label className="mb-1 block font-medium">Event Date</label>
                  <input type="date" value={eventDate} onChange={(e) => setEventDate(e.target.value)} className="luxury-input" />
                </div>
                <div>
                  <label className="mb-1 block font-medium">Location</label>
                  <input type="text" value={eventLocation} onChange={(e) => setEventLocation(e.target.value)} className="luxury-input" />
                </div>
                <div>
                  <label className="mb-1 block font-medium">Expiry Date</label>
                  <input type="date" value={expiryDate} onChange={(e) => setExpiryDate(e.target.value)} className="luxury-input" />
                </div>
              </div>

              {/* Line Items */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="font-bold uppercase tracking-wider text-charcoal-600">
                    Service & Optional Cost Items
                  </span>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => addItem('service')} className="btn-secondary px-2.5 py-1 text-[11px]">
                      + Add Service
                    </button>
                    <button type="button" onClick={() => addItem('optional')} className="btn-secondary px-2.5 py-1 text-[11px]">
                      + Add Optional
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  {items.map((it, idx) => (
                    <div key={idx} className="grid grid-cols-12 items-center gap-2 rounded-lg border border-ivory-200 bg-ivory p-2.5">
                      <div className="col-span-4">
                        <input
                          type="text"
                          value={it.item_name}
                          onChange={(e) => updateItem(idx, { item_name: e.target.value })}
                          placeholder="Item name"
                          className="luxury-input text-xs"
                        />
                      </div>
                      <div className="col-span-2">
                        <select
                          value={it.item_type}
                          onChange={(e) => updateItem(idx, { item_type: e.target.value as 'service' | 'optional' })}
                          className="luxury-input text-xs"
                        >
                          <option value="service">Core</option>
                          <option value="optional">Optional</option>
                        </select>
                      </div>
                      <div className="col-span-2">
                        <input
                          type="number"
                          min={1}
                          value={it.quantity}
                          onChange={(e) => updateItem(idx, { quantity: Number(e.target.value) })}
                          className="luxury-input text-xs"
                        />
                      </div>
                      <div className="col-span-3">
                        <input
                          type="number"
                          min={0}
                          value={it.unit_price}
                          onChange={(e) => updateItem(idx, { unit_price: Number(e.target.value) })}
                          className="luxury-input text-xs"
                        />
                      </div>
                      <div className="col-span-1 text-right">
                        <button type="button" onClick={() => removeItem(idx)} className="text-charcoal-400 hover:text-burgundy">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block font-medium">Discount (INR)</label>
                  <input type="number" min={0} value={discountAmount} onChange={(e) => setDiscountAmount(Number(e.target.value))} className="luxury-input" />
                </div>
                <div>
                  <label className="mb-1 block font-medium">Tax Rate (%)</label>
                  <input type="number" min={0} max={50} step={0.5} value={taxRate} onChange={(e) => setTaxRate(Number(e.target.value))} className="luxury-input" />
                </div>
                <div className="rounded-xl bg-ivory-200/70 p-3">
                  <span className="block text-[10px] uppercase text-charcoal-500">Calculated Quote Total</span>
                  <span className="font-display text-2xl font-bold text-burgundy">
                    {formatCurrency(grandTotal)}
                  </span>
                </div>
              </div>

              <div>
                <label className="mb-1 block font-medium">Terms & Notes</label>
                <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className="luxury-input" placeholder="Include deposit schedule, travel inclusions, or setup timings..." />
              </div>

              <div className="flex justify-end gap-2 border-t border-ivory-200 pt-3">
                <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
                <button type="button" disabled={submitting} onClick={() => submitQuotation('Draft')} className="btn-secondary">
                  Save as Draft
                </button>
                <button type="button" disabled={submitting} onClick={() => submitQuotation('Sent')} className="btn-primary">
                  <Send className="h-3.5 w-3.5" /> {submitting ? 'Sending...' : 'Send Quotation'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Extend Expiry Modal */}
      {extendTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/55 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleExtendSubmit}
            className="luxury-card w-full max-w-md space-y-4 rounded-2xl p-6 shadow-elevated"
          >
            <div className="flex items-center justify-between border-b border-ivory-200 pb-3">
              <h2 className="font-display text-xl font-bold text-charcoal">
                Extend Validity — {extendTarget.quotation_code}
              </h2>
              <button type="button" onClick={() => setExtendTarget(null)} aria-label="Close modal">
                <X className="h-5 w-5 text-charcoal-500" />
              </button>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-charcoal">New Expiry Date *</label>
              <input
                type="date"
                required
                aria-label="New Expiry Date"
                value={extendDate}
                onChange={(e) => setExtendDate(e.target.value)}
                className="luxury-input text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-charcoal">Note for Client</label>
              <textarea
                rows={2}
                value={extendNote}
                onChange={(e) => setExtendNote(e.target.value)}
                placeholder="Optional validity extension note..."
                className="luxury-input text-xs"
              />
            </div>
            <div className="flex justify-end gap-2 border-t border-ivory-200 pt-3">
              <button type="button" onClick={() => setExtendTarget(null)} className="btn-secondary text-xs">
                Cancel
              </button>
              <button type="submit" disabled={extending} className="btn-primary text-xs">
                {extending ? 'Saving...' : 'Confirm Extension'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
