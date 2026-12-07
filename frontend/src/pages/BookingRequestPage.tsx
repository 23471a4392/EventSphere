import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { CalendarCheck, CheckCircle2, Sparkles } from 'lucide-react';
import { api, formatCurrency } from '../api/client';
import { ServicePackage, VendorDetail } from '../types';
import { useMarketplace } from '../context/MarketplaceContext';

const SERVICE_OPTIONS = [
  'Full Event Coverage',
  'Pre-Event Consultation',
  'Custom Styling & Setup',
  'On-Site Coordination Crew',
  'Extended Evening Hours',
  'Express Delivery / Turnaround',
];

export function BookingRequestPage() {
  const { vendorId } = useParams<{ vendorId: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { notify } = useMarketplace();

  const [vendor, setVendor] = useState<VendorDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [step, setStep] = useState(1);

  const [selectedPkgId, setSelectedPkgId] = useState<number | null>(
    searchParams.get('package') ? Number(searchParams.get('package')) : null
  );
  const [eventType, setEventType] = useState('Wedding');
  const [eventDate, setEventDate] = useState('');
  const [eventLocation, setEventLocation] = useState('');
  const [guestCount, setGuestCount] = useState(200);
  const [requiredServices, setRequiredServices] = useState<string[]>(['Full Event Coverage']);
  const [additionalRequirements, setAdditionalRequirements] = useState('');
  const [budget, setBudget] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!vendorId) return;
    api
      .get<VendorDetail>(`/vendors/${vendorId}`)
      .then((v) => {
        setVendor(v);
        setEventLocation(v.city);
        const initialPkg =
          v.packages.find((p) => p.id === selectedPkgId) || v.packages[0] || null;
        if (initialPkg) {
          setSelectedPkgId(initialPkg.id);
          setBudget(initialPkg.price);
        } else {
          setBudget(v.starting_price);
        }
      })
      .catch((err) => setError(err.message || 'Vendor not found.'))
      .finally(() => setLoading(false));
  }, [vendorId]);

  const selectedPkg: ServicePackage | undefined = vendor?.packages.find((p) => p.id === selectedPkgId);

  const toggleService = (svc: string) => {
    setRequiredServices((prev) =>
      prev.includes(svc) ? prev.filter((x) => x !== svc) : [...prev, svc]
    );
  };

  const blockedDates = (vendor?.availability || [])
    .filter((a) => a.status !== 'available')
    .map((a) => a.date)
    .sort();
  const blockedDatesSet = new Set(blockedDates);
  const isDateBlocked = eventDate ? blockedDatesSet.has(eventDate) : false;
  const exceedsCapacity = Boolean(vendor?.max_capacity && guestCount > vendor.max_capacity);
  const estimatedValue = selectedPkg ? selectedPkg.price : budget;
  const estimatedDeposit = Math.round(estimatedValue * 0.3);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vendor) return;
    setError('');
    if (!eventDate) {
      setError('Please select an event date.');
      return;
    }
    if (isDateBlocked) {
      setError('Selected date is unavailable on this vendor’s calendar. Please pick another date.');
      return;
    }
    setSubmitting(true);
    try {
      const created = await api.post<any>('/bookings', {
        vendor_id: vendor.id,
        package_id: selectedPkgId,
        event_type: eventType,
        event_date: eventDate,
        event_location: eventLocation,
        guest_count: Number(guestCount),
        required_services: requiredServices,
        additional_requirements: additionalRequirements,
        budget: Number(budget),
      });
      notify(`Booking request ${created.booking_code} submitted!`, 'success');
      navigate('/bookings');
    } catch (err: any) {
      setError(err.message || 'Could not submit booking request.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <div className="h-72 animate-pulse rounded-2xl bg-ivory-200" />
      </div>
    );
  }

  if (!vendor) {
    return (
      <div className="mx-auto max-w-xl px-4 py-14 text-center">
        <p className="text-burgundy">{error || 'Studio not found.'}</p>
        <Link to="/vendors" className="btn-primary mt-4">Back to Explore</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <div className="mb-6">
        <Link to={`/vendors/${vendor.id}`} className="text-xs font-medium text-burgundy hover:underline">
          ← Back to {vendor.business_name}
        </Link>
        <h1 className="font-display mt-1 text-3xl font-bold text-charcoal">
          Request Booking — {vendor.business_name}
        </h1>
        <p className="text-xs text-charcoal-500">
          Follow the guided booking steps. Your event date is checked against live studio availability.
        </p>
      </div>

      {/* Stepper */}
      <div className="mb-6 grid grid-cols-3 gap-2">
        {[
          { n: 1, title: 'Select Package' },
          { n: 2, title: 'Event & Services' },
          { n: 3, title: 'Review & Submit' },
        ].map((s) => (
          <button
            key={s.n}
            type="button"
            onClick={() => setStep(s.n)}
            className={`rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition-colors ${
              step === s.n
                ? 'border-burgundy bg-burgundy text-ivory-50'
                : step > s.n
                ? 'border-forest/40 bg-forest-50 text-forest'
                : 'border-[#dfd2be] bg-ivory-50 text-charcoal-500'
            }`}
          >
            Step {s.n}: {s.title}
          </button>
        ))}
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-burgundy-200 bg-burgundy-50 px-4 py-3 text-xs text-burgundy">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="luxury-card rounded-2xl p-6 shadow-luxury">
        {step === 1 && (
          <div className="space-y-4">
            <h2 className="font-display text-2xl font-bold text-charcoal">Choose a Service Package</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {vendor.packages.map((pkg) => {
                const active = selectedPkgId === pkg.id;
                return (
                  <button
                    key={pkg.id}
                    type="button"
                    onClick={() => {
                      setSelectedPkgId(pkg.id);
                      setBudget(pkg.price);
                    }}
                    className={`rounded-xl border p-4 text-left transition-all ${
                      active
                        ? 'border-burgundy bg-burgundy-50/70 ring-1 ring-burgundy'
                        : 'border-[#dfd2be] bg-ivory hover:border-burgundy/40'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-display text-lg font-bold text-charcoal">{pkg.name}</span>
                      <span className="text-sm font-bold text-burgundy">{formatCurrency(pkg.price)}</span>
                    </div>
                    {pkg.description && <p className="mt-1 text-xs text-charcoal-600">{pkg.description}</p>}
                    <div className="mt-2 flex flex-wrap gap-1">
                      {(pkg.deliverables || []).slice(0, 3).map((d, i) => (
                        <span key={i} className="rounded bg-ivory-200/80 px-2 py-0.5 text-[10px] text-charcoal-600">
                          {d}
                        </span>
                      ))}
                    </div>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => {
                  setSelectedPkgId(null);
                  setBudget(vendor.starting_price);
                }}
                className={`rounded-xl border p-4 text-left transition-all ${
                  selectedPkgId === null
                    ? 'border-burgundy bg-burgundy-50/70 ring-1 ring-burgundy'
                    : 'border-[#dfd2be] bg-ivory hover:border-burgundy/40'
                }`}
              >
                <span className="font-display text-lg font-bold text-charcoal">Custom Package / Bespoke Scope</span>
                <p className="mt-1 text-xs text-charcoal-600">
                  Specify your own target budget and requirements; vendor can reply with a custom quotation.
                </p>
              </button>
            </div>
            <div className="flex justify-end pt-2">
              <button type="button" onClick={() => setStep(2)} className="btn-primary">
                Continue to Event Details →
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <h2 className="font-display text-2xl font-bold text-charcoal">Event Details & Requirements</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium">Event Type *</label>
                <select value={eventType} onChange={(e) => setEventType(e.target.value)} className="luxury-input">
                  <option value="Wedding">Wedding</option>
                  <option value="Engagement Ceremony">Engagement Ceremony</option>
                  <option value="Sangeet & Mehendi">Sangeet & Mehendi</option>
                  <option value="Reception Gala">Reception Gala</option>
                  <option value="Milestone Birthday">Milestone Birthday</option>
                  <option value="Anniversary Celebration">Anniversary Celebration</option>
                  <option value="Corporate Gala">Corporate Gala</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Event Date *</label>
                <input
                  type="date"
                  required
                  min={new Date().toISOString().split('T')[0]}
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  className={`luxury-input ${isDateBlocked ? 'border-burgundy ring-1 ring-burgundy' : ''}`}
                />
                {isDateBlocked && (
                  <p className="mt-1 text-[11px] font-medium text-burgundy">
                    This date is blocked or already booked on the vendor’s calendar.
                  </p>
                )}
                {!isDateBlocked && blockedDates.length > 0 && (
                  <p className="mt-1 text-[11px] text-charcoal-400">
                    Unavailable dates: {blockedDates.slice(0, 4).join(', ')}
                    {blockedDates.length > 4 ? ` (+${blockedDates.length - 4} more)` : ''}
                  </p>
                )}
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Event Location / Venue *</label>
                <input type="text" required value={eventLocation} onChange={(e) => setEventLocation(e.target.value)} className="luxury-input" placeholder="e.g. Taj Lake Palace, Udaipur" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">
                  Estimated Guests * {vendor.max_capacity ? `(Max ${vendor.max_capacity})` : ''}
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  max={vendor.max_capacity || 20000}
                  value={guestCount}
                  onChange={(e) => setGuestCount(Number(e.target.value))}
                  className={`luxury-input ${vendor.max_capacity && guestCount > vendor.max_capacity ? 'border-burgundy ring-1 ring-burgundy' : ''}`}
                />
                {vendor.max_capacity && guestCount > vendor.max_capacity && (
                  <p className="mt-1 text-[11px] font-medium text-burgundy">
                    Exceeds studio capacity of {vendor.max_capacity} guests.
                  </p>
                )}
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Target Budget (INR) *</label>
                <input type="number" required min={0} value={budget} onChange={(e) => setBudget(Number(e.target.value))} className="luxury-input" />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium">Required Services</label>
              <div className="flex flex-wrap gap-2">
                {SERVICE_OPTIONS.map((svc) => {
                  const active = requiredServices.includes(svc);
                  return (
                    <button
                      key={svc}
                      type="button"
                      onClick={() => toggleService(svc)}
                      className={`rounded-full border px-3 py-1 text-xs font-medium ${
                        active
                          ? 'border-forest bg-forest text-ivory-50'
                          : 'border-[#dfd2be] bg-ivory text-charcoal hover:border-forest/50'
                      }`}
                    >
                      {svc}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium">Additional Notes & Vision</label>
              <textarea
                rows={3}
                value={additionalRequirements}
                onChange={(e) => setAdditionalRequirements(e.target.value)}
                className="luxury-input"
                placeholder="Share color palette, timings, venue restrictions, or cultural traditions..."
              />
            </div>

            <div className="flex justify-between pt-2">
              <button type="button" onClick={() => setStep(1)} className="btn-secondary">
                ← Back
              </button>
              <button
                type="button"
                disabled={isDateBlocked || exceedsCapacity}
                onClick={() => setStep(3)}
                className="btn-primary"
              >
                Review Booking →
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <h2 className="font-display text-2xl font-bold text-charcoal">Confirm & Submit Request</h2>
            <div className="rounded-xl border border-gold-200 bg-ivory p-4 text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-charcoal-500">Vendor Studio</span>
                <span className="font-semibold text-charcoal">{vendor.business_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-charcoal-500">Package</span>
                <span className="font-semibold text-charcoal">{selectedPkg ? selectedPkg.name : 'Custom Scope'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-charcoal-500">Event & Date</span>
                <span className="font-semibold text-charcoal">{eventType} on {eventDate || 'Not set'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-charcoal-500">Location & Guests</span>
                <span className="font-semibold text-charcoal">{eventLocation} ({guestCount} guests)</span>
              </div>
              <div className="flex justify-between border-t border-ivory-200 pt-2 text-sm">
                <span className="font-semibold text-charcoal">Estimated Budget / Package</span>
                <span className="font-bold text-burgundy">{formatCurrency(estimatedValue)}</span>
              </div>
              <div className="flex justify-between text-[11px] text-charcoal-500">
                <span>Typical 30% Confirmation Deposit (Demo)</span>
                <span className="font-semibold text-forest">{formatCurrency(estimatedDeposit)}</span>
              </div>
            </div>

            <div className="flex items-start gap-2 rounded-lg bg-forest-50 p-3 text-xs text-forest-700">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                Submitting a booking request is free. The vendor can accept directly or send an itemized custom quotation for your confirmation.
              </span>
            </div>

            <div className="flex justify-between pt-2">
              <button type="button" onClick={() => setStep(2)} className="btn-secondary">
                ← Edit Details
              </button>
              <button type="submit" disabled={submitting || isDateBlocked} className="btn-primary">
                <CalendarCheck className="h-4 w-4" />
                {submitting ? 'Submitting...' : 'Submit Booking Request'}
              </button>
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
