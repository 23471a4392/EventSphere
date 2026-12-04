import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Download, FileText, Plus, Scale, X } from 'lucide-react';
import { api, formatCurrency } from '../api/client';
import { Quotation, VendorCard } from '../types';
import { StatusBadge } from '../components/StatusBadge';
import { EmptyState } from '../components/EmptyState';
import { useMarketplace } from '../context/MarketplaceContext';

export function QuotationsPage() {
  const { notify } = useMarketplace();
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [vendors, setVendors] = useState<VendorCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedQuote, setSelectedQuote] = useState<Quotation | null>(null);
  const [selectedOptionals, setSelectedOptionals] = useState<number[]>([]);
  const [compareIds, setCompareIds] = useState<number[]>([]);
  const [requestOpen, setRequestOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Request quote form
  const [reqVendorId, setReqVendorId] = useState<number>(0);
  const [reqEventType, setReqEventType] = useState('Wedding');
  const [reqDate, setReqDate] = useState('');
  const [reqLocation, setReqLocation] = useState('');
  const [reqGuests, setReqGuests] = useState(200);
  const [reqNotes, setReqNotes] = useState('');

  const loadData = () => {
    setLoading(true);
    Promise.all([
      api.get<Quotation[]>('/quotations/my'),
      api.get<{ items: VendorCard[] }>('/vendors?limit=30'),
    ])
      .then(([qs, vRes]) => {
        setQuotations(qs);
        setVendors(vRes.items);
        if (vRes.items[0] && !reqVendorId) setReqVendorId(vRes.items[0].id);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, []);

  const openDetail = (q: Quotation) => {
    setSelectedQuote(q);
    setSelectedOptionals(
      q.items.filter((i) => i.item_type === 'optional' && i.is_selected).map((i) => i.id)
    );
  };

  const toggleOptional = (id: number) => {
    setSelectedOptionals((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const computeLivePreview = (q: Quotation) => {
    const subtotal = q.items.reduce((acc, it) => {
      if (it.item_type === 'service' || selectedOptionals.includes(it.id)) {
        return acc + it.total_price;
      }
      return acc;
    }, 0);
    const taxable = Math.max(0, subtotal - q.discount_amount);
    const tax = (taxable * q.tax_rate) / 100;
    return { subtotal, tax, total: taxable + tax };
  };

  const handleRespond = async (action: 'accept' | 'decline') => {
    if (!selectedQuote) return;
    setSubmitting(true);
    try {
      await api.post(`/quotations/${selectedQuote.id}/respond`, {
        action,
        selected_optional_item_ids: selectedOptionals,
      });
      notify(
        action === 'accept'
          ? 'Quotation accepted! Your booking is now Confirmed.'
          : 'Quotation declined.',
        action === 'accept' ? 'success' : 'info'
      );
      setSelectedQuote(null);
      loadData();
    } catch (err: any) {
      notify(err.message || 'Could not update quotation.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/quotations/request', {
        vendor_id: reqVendorId,
        event_type: reqEventType,
        event_date: reqDate || null,
        event_location: reqLocation,
        guest_count: Number(reqGuests),
        notes: reqNotes,
      });
      notify('Custom quotation request sent to vendor!', 'success');
      setRequestOpen(false);
      setReqNotes('');
    } catch (err: any) {
      notify(err.message || 'Request failed.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleCompareQuote = (id: number) => {
    setCompareIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 3 ? [...prev, id] : prev
    );
  };

  const comparedQuotes = quotations.filter((q) => compareIds.includes(q.id));

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-[#e4d7c3] pb-5">
        <div>
          <span className="text-xs font-semibold uppercase tracking-widest text-burgundy">
            Proposals & Pricing Breakdown
          </span>
          <h1 className="font-display mt-1 text-3xl font-bold text-charcoal">
            Quotation Management
          </h1>
          <p className="mt-1 text-sm text-charcoal-600">
            Review itemized proposals, toggle optional add-ons, compare quotes, or accept to confirm your booking.
          </p>
        </div>
        <button type="button" onClick={() => setRequestOpen(true)} className="btn-primary text-xs">
          <Plus className="h-3.5 w-3.5" /> Request Custom Quotation
        </button>
      </div>

      {/* Compare Quotations Strip */}
      {comparedQuotes.length > 0 && (
        <div className="luxury-card mb-6 rounded-2xl p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display flex items-center gap-2 text-xl font-bold text-charcoal">
              <Scale className="h-4 w-4 text-burgundy" /> Comparing {comparedQuotes.length} Quotations
            </h2>
            <button type="button" onClick={() => setCompareIds([])} className="text-xs text-burgundy hover:underline">
              Clear comparison
            </button>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {comparedQuotes.map((q) => (
              <div key={q.id} className="rounded-xl border border-gold-200 bg-ivory p-4 text-xs">
                <p className="font-semibold text-burgundy">{q.quotation_code}</p>
                <h3 className="font-display text-lg font-bold text-charcoal">{q.vendor_name}</h3>
                <p className="text-charcoal-600">{q.title}</p>
                <div className="mt-3 space-y-1 border-t border-ivory-200 pt-2">
                  <div className="flex justify-between"><span>Subtotal</span><span>{formatCurrency(q.subtotal)}</span></div>
                  <div className="flex justify-between text-forest"><span>Discount</span><span>-{formatCurrency(q.discount_amount)}</span></div>
                  <div className="flex justify-between"><span>Tax ({q.tax_rate}%)</span><span>{formatCurrency(q.tax_amount)}</span></div>
                  <div className="flex justify-between font-bold text-burgundy text-sm pt-1">
                    <span>Total</span><span>{formatCurrency(q.total_amount)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-xl bg-ivory-200" />
          ))}
        </div>
      ) : quotations.length === 0 ? (
        <EmptyState
          icon={<FileText className="h-5 w-5" />}
          title="No quotations received yet"
          description="Request a custom quotation from any vendor studio or explore curated packages."
          action={
            <button type="button" onClick={() => setRequestOpen(true)} className="btn-primary text-xs">
              Request Custom Quote
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {quotations.map((q) => (
            <div key={q.id} className="luxury-card flex flex-col justify-between rounded-xl p-5">
              <div>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-charcoal-400">
                      {q.quotation_code} {q.is_sample_data ? '• Sample' : ''}
                    </span>
                    <h2 className="font-display text-xl font-bold text-charcoal">{q.title}</h2>
                    <Link to={`/vendors/${q.vendor_id}`} className="text-xs font-medium text-burgundy hover:underline">
                      {q.vendor_name} ({q.vendor_city})
                    </Link>
                  </div>
                  <StatusBadge status={q.status} />
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2 rounded-lg bg-ivory p-3 text-xs">
                  <div>
                    <span className="text-charcoal-400">Event:</span>{' '}
                    <span className="font-medium text-charcoal">{q.event_type}</span>
                  </div>
                  <div>
                    <span className="text-charcoal-400">Date:</span>{' '}
                    <span className="font-medium text-charcoal">{q.event_date || 'Flexible'}</span>
                  </div>
                  <div>
                    <span className="text-charcoal-400">Valid Until:</span>{' '}
                    <span className="font-medium text-charcoal">{q.expiry_date || 'N/A'}</span>
                  </div>
                  <div>
                    <span className="text-charcoal-400">Final Total:</span>{' '}
                    <span className="font-bold text-burgundy">{formatCurrency(q.total_amount)}</span>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-ivory-200 pt-3">
                <label className="flex cursor-pointer items-center gap-1.5 text-xs text-charcoal-600">
                  <input
                    type="checkbox"
                    checked={compareIds.includes(q.id)}
                    onChange={() => toggleCompareQuote(q.id)}
                    className="accent-burgundy"
                  />
                  Compare quote
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => api.downloadFile(`/quotations/${q.id}/pdf`, `${q.quotation_code}.pdf`)}
                    className="btn-secondary px-3 py-1.5 text-xs"
                  >
                    <Download className="h-3.5 w-3.5" /> PDF
                  </button>
                  <button type="button" onClick={() => openDetail(q)} className="btn-primary px-3.5 py-1.5 text-xs">
                    View Breakdown & Respond
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Breakdown & Accept/Decline Modal */}
      {selectedQuote && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/55 p-4 backdrop-blur-sm">
          <div className="luxury-card max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl p-6 shadow-elevated">
            <div className="flex items-start justify-between gap-3 border-b border-ivory-200 pb-3">
              <div>
                <span className="text-xs font-semibold text-burgundy">{selectedQuote.quotation_code}</span>
                <h2 className="font-display text-2xl font-bold text-charcoal">{selectedQuote.title}</h2>
                <p className="text-xs text-charcoal-500">From {selectedQuote.vendor_name}</p>
              </div>
              <button type="button" onClick={() => setSelectedQuote(null)}>
                <X className="h-5 w-5 text-charcoal-500" />
              </button>
            </div>

            {selectedQuote.notes && (
              <p className="mt-3 rounded-lg bg-ivory p-3 text-xs text-charcoal-700">
                {selectedQuote.notes}
              </p>
            )}

            <div className="mt-4 space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-charcoal-500">
                Itemized Services & Optional Add-Ons
              </h3>
              {selectedQuote.items.map((item) => {
                const isOpt = item.item_type === 'optional';
                const checked = !isOpt || selectedOptionals.includes(item.id);
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-ivory-200 bg-ivory-50 p-3 text-xs"
                  >
                    <div className="flex items-start gap-2.5">
                      {isOpt && selectedQuote.status === 'Sent' ? (
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleOptional(item.id)}
                          className="mt-0.5 h-4 w-4 accent-burgundy"
                        />
                      ) : (
                        <Check className={`mt-0.5 h-4 w-4 ${checked ? 'text-forest' : 'text-charcoal-200'}`} />
                      )}
                      <div>
                        <p className="font-semibold text-charcoal">
                          {item.item_name}{' '}
                          {isOpt && (
                            <span className="ml-1 rounded bg-gold-100 px-1.5 py-0.5 text-[10px] font-medium text-gold-700">
                              Optional Add-on
                            </span>
                          )}
                        </p>
                        {item.description && <p className="text-charcoal-500">{item.description}</p>}
                        <p className="text-[11px] text-charcoal-400">
                          {item.quantity} × {formatCurrency(item.unit_price)}
                        </p>
                      </div>
                    </div>
                    <span className="font-semibold text-charcoal">{formatCurrency(item.total_price)}</span>
                  </div>
                );
              })}
            </div>

            {(() => {
              const totals = computeLivePreview(selectedQuote);
              return (
                <div className="mt-4 rounded-xl border border-gold-200 bg-ivory p-4 text-xs space-y-1.5">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span>{formatCurrency(totals.subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-forest">
                    <span>Studio Discount</span>
                    <span>-{formatCurrency(selectedQuote.discount_amount)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Tax ({selectedQuote.tax_rate}%)</span>
                    <span>{formatCurrency(totals.tax)}</span>
                  </div>
                  <div className="flex justify-between border-t border-ivory-300 pt-2 text-base font-bold text-burgundy">
                    <span>Final Payable Total</span>
                    <span>{formatCurrency(totals.total)}</span>
                  </div>
                </div>
              );
            })()}

            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button type="button" onClick={() => setSelectedQuote(null)} className="btn-secondary">
                Close
              </button>
              {selectedQuote.status === 'Sent' && (
                <>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleRespond('decline')}
                    className="btn-secondary text-burgundy border-burgundy-200"
                  >
                    Decline Quote
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleRespond('accept')}
                    className="btn-forest"
                  >
                    {submitting ? 'Confirming...' : 'Accept Quote & Confirm Booking'}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Request Quote Modal */}
      {requestOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/55 p-4 backdrop-blur-sm">
          <div className="luxury-card w-full max-w-md rounded-2xl p-6 shadow-elevated">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-display text-2xl font-bold text-charcoal">Request Custom Quotation</h3>
              <button type="button" onClick={() => setRequestOpen(false)}>
                <X className="h-4 w-4 text-charcoal-500" />
              </button>
            </div>
            <form onSubmit={handleRequestQuote} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium">Select Studio *</label>
                <select
                  value={reqVendorId}
                  onChange={(e) => setReqVendorId(Number(e.target.value))}
                  className="luxury-input"
                >
                  {vendors.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.business_name} ({v.city})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Event Type *</label>
                <input type="text" required value={reqEventType} onChange={(e) => setReqEventType(e.target.value)} className="luxury-input" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium">Event Date</label>
                  <input type="date" value={reqDate} onChange={(e) => setReqDate(e.target.value)} className="luxury-input" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium">Guests</label>
                  <input type="number" min={1} value={reqGuests} onChange={(e) => setReqGuests(Number(e.target.value))} className="luxury-input" />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">City / Venue</label>
                <input type="text" value={reqLocation} onChange={(e) => setReqLocation(e.target.value)} className="luxury-input" placeholder="e.g. Jaipur" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Detailed Requirements *</label>
                <textarea required minLength={5} rows={3} value={reqNotes} onChange={(e) => setReqNotes(e.target.value)} className="luxury-input" placeholder="Describe the deliverables you'd like quoted..." />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setRequestOpen(false)} className="btn-secondary">Cancel</button>
                <button type="submit" disabled={submitting} className="btn-primary">
                  {submitting ? 'Sending...' : 'Send Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
