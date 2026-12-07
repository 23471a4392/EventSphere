import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  BadgeCheck,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  Heart,
  MapPin,
  MessageSquare,
  Scale,
  Search,
  Share2,
  Sparkles,
  Star,
  Users,
  X,
} from 'lucide-react';
import { api, formatCurrency, resolveAssetUrl } from '../api/client';
import { PortfolioImage, VendorDetail } from '../types';
import { useAuth } from '../context/AuthContext';
import { useMarketplace } from '../context/MarketplaceContext';

export function VendorDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { compareIds, toggleCompare, favoriteIds, toggleFavorite, notify } = useMarketplace();

  const [vendor, setVendor] = useState<VendorDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lightboxImg, setLightboxImg] = useState<PortfolioImage | null>(null);
  const [pkgFilter, setPkgFilter] = useState('');

  const handleCopyStudioLink = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(window.location.href);
      }
      notify('Studio profile link copied to clipboard.', 'success');
    } catch {
      notify('Studio profile URL ready in your browser address bar.', 'info');
    }
  };

  // Modals
  const [quoteModalOpen, setQuoteModalOpen] = useState(false);
  const [messageModalOpen, setMessageModalOpen] = useState(false);
  const [reportTarget, setReportTarget] = useState<{ type: 'vendor' | 'review'; id: number } | null>(null);

  // Quote request form
  const [qEventType, setQEventType] = useState('Wedding');
  const [qDate, setQDate] = useState('');
  const [qLocation, setQLocation] = useState('');
  const [qGuests, setQGuests] = useState(200);
  const [qNotes, setQNotes] = useState('');
  const [submittingQuote, setSubmittingQuote] = useState(false);

  // Message form
  const [msgSubject, setMsgSubject] = useState('Celebration Inquiry');
  const [msgText, setMsgText] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);

  // Report form
  const [repReason, setRepReason] = useState('');
  const [repDetails, setRepDetails] = useState('');

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    api
      .get<VendorDetail>(`/vendors/${id}`)
      .then((data) => {
        setVendor(data);
        setQLocation(data.city);
      })
      .catch((err) => setError(err.message || 'Studio not found.'))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (!lightboxImg || !vendor) return;
    const imgs = vendor.portfolio_images || [];
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxImg(null);
      } else if (e.key === 'ArrowRight' && imgs.length > 1) {
        const idx = imgs.findIndex((i) => i.id === lightboxImg.id);
        setLightboxImg(imgs[(idx + 1) % imgs.length]);
      } else if (e.key === 'ArrowLeft' && imgs.length > 1) {
        const idx = imgs.findIndex((i) => i.id === lightboxImg.id);
        setLightboxImg(imgs[(idx - 1 + imgs.length) % imgs.length]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxImg, vendor]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="h-72 animate-pulse rounded-2xl bg-ivory-200" />
      </div>
    );
  }

  if (error || !vendor) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-14 text-center">
        <h1 className="font-display text-3xl font-bold text-charcoal">Studio Not Available</h1>
        <p className="mt-2 text-sm text-charcoal-600">{error || 'Unable to locate this vendor.'}</p>
        <Link to="/vendors" className="btn-primary mt-5">
          Back to Directory
        </Link>
      </div>
    );
  }

  const isFav = favoriteIds.includes(vendor.id);
  const isCompared = compareIds.includes(vendor.id);

  const handleRequestQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }
    setSubmittingQuote(true);
    try {
      await api.post('/quotations/request', {
        vendor_id: vendor.id,
        event_type: qEventType,
        event_date: qDate || null,
        event_location: qLocation,
        guest_count: Number(qGuests),
        notes: qNotes,
      });
      notify('Custom quotation request sent to the studio!', 'success');
      setQuoteModalOpen(false);
      setQNotes('');
    } catch (err: any) {
      notify(err.message || 'Could not submit quotation request.', 'error');
    } finally {
      setSubmittingQuote(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }
    setSendingMsg(true);
    try {
      await api.post('/conversations', {
        vendor_id: vendor.id,
        subject: msgSubject,
        initial_message: msgText,
      });
      notify('Message sent! Opening your inbox.', 'success');
      setMessageModalOpen(false);
      navigate('/messages');
    } catch (err: any) {
      notify(err.message || 'Could not send message.', 'error');
    } finally {
      setSendingMsg(false);
    }
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportTarget) return;
    try {
      await api.post('/reports', {
        target_type: reportTarget.type,
        target_id: reportTarget.id,
        reason: repReason,
        details: repDetails,
      });
      notify('Report submitted for administrator review.', 'success');
      setReportTarget(null);
      setRepReason('');
      setRepDetails('');
    } catch (err: any) {
      notify(err.message || 'Failed to submit report.', 'error');
    }
  };

  const blockedDates = vendor.availability.filter((a) => a.status !== 'available');

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Breadcrumb */}
      <div className="mb-4 flex items-center gap-2 text-xs text-charcoal-500">
        <Link to="/vendors" className="hover:text-burgundy">Explore Vendors</Link>
        <span>/</span>
        {vendor.categories[0] && (
          <>
            <Link to={`/categories/${vendor.categories[0].slug}`} className="hover:text-burgundy">
              {vendor.categories[0].name}
            </Link>
            <span>/</span>
          </>
        )}
        <span className="font-medium text-charcoal">{vendor.business_name}</span>
      </div>

      {/* Hero Banner */}
      <div className="luxury-card overflow-hidden rounded-2xl">
        <div className="relative h-64 w-full bg-burgundy-900 sm:h-80">
          <img
            src={resolveAssetUrl(vendor.cover_image_url)}
            alt={vendor.business_name}
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-charcoal/85 via-charcoal/30 to-transparent" />
          <div className="absolute bottom-5 left-5 right-5 flex flex-wrap items-end justify-between gap-4 text-ivory-50">
            <div>
              <div className="mb-2 flex flex-wrap items-center gap-2">
                {vendor.is_verified && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-forest px-2.5 py-0.5 text-xs font-semibold text-ivory-50">
                    <BadgeCheck className="h-3.5 w-3.5" /> Verified Artisan
                  </span>
                )}
                {vendor.is_featured && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-gold px-2.5 py-0.5 text-xs font-semibold text-charcoal">
                    <Sparkles className="h-3.5 w-3.5" /> Featured Studio
                  </span>
                )}
                {vendor.is_sample_data && (
                  <span className="rounded-full bg-charcoal/80 px-2.5 py-0.5 text-[11px] text-ivory-200 border border-gold/40">
                    Sample Showcase Profile
                  </span>
                )}
              </div>
              <h1 className="font-display text-3xl font-bold sm:text-4xl">{vendor.business_name}</h1>
              <p className="mt-1 text-sm text-ivory-200">{vendor.tagline}</p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => toggleCompare(vendor.id)}
                className={`rounded-lg px-3 py-2 text-xs font-medium backdrop-blur-sm transition-colors ${
                  isCompared ? 'bg-gold text-charcoal' : 'bg-ivory-50/90 text-charcoal hover:bg-gold-100'
                }`}
              >
                <Scale className="mr-1.5 inline h-3.5 w-3.5" />
                {isCompared ? 'In Comparison' : 'Compare'}
              </button>
              <button
                type="button"
                onClick={() => toggleFavorite(vendor.id)}
                className={`rounded-lg px-3 py-2 text-xs font-medium backdrop-blur-sm transition-colors ${
                  isFav ? 'bg-burgundy text-ivory-50' : 'bg-ivory-50/90 text-charcoal hover:bg-rose-light'
                }`}
              >
                <Heart className={`mr-1.5 inline h-3.5 w-3.5 ${isFav ? 'fill-current' : ''}`} />
                {isFav ? 'Saved' : 'Save'}
              </button>
              <button
                type="button"
                onClick={handleCopyStudioLink}
                className="rounded-lg bg-ivory-50/90 px-3 py-2 text-xs font-medium text-charcoal backdrop-blur-sm transition-colors hover:bg-gold-100"
              >
                <Share2 className="mr-1.5 inline h-3.5 w-3.5" />
                Share Link
              </button>
            </div>
          </div>
        </div>

        {/* Meta strip */}
        <div className="grid grid-cols-2 gap-4 border-t border-ivory-200 bg-ivory-50 px-5 py-4 sm:grid-cols-5">
          <div className="flex items-center gap-2 text-xs">
            <MapPin className="h-4 w-4 text-burgundy" />
            <div>
              <span className="block text-[10px] uppercase text-charcoal-400">Location</span>
              <span className="font-semibold text-charcoal">{vendor.city}{vendor.state ? `, ${vendor.state}` : ''}</span>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <Star className="h-4 w-4 fill-gold text-gold" />
            <div>
              <span className="block text-[10px] uppercase text-charcoal-400">Client Rating</span>
              <span className="font-semibold text-charcoal">
                {vendor.average_rating > 0 ? `${vendor.average_rating.toFixed(1)} (${vendor.review_count})` : 'New Studio'}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <Sparkles className="h-4 w-4 text-burgundy" />
            <div>
              <span className="block text-[10px] uppercase text-charcoal-400">Experience</span>
              <span className="font-semibold text-charcoal">{vendor.years_experience} Years</span>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <Users className="h-4 w-4 text-forest" />
            <div>
              <span className="block text-[10px] uppercase text-charcoal-400">Capacity</span>
              <span className="font-semibold text-charcoal">{vendor.max_capacity ? `Up to ${vendor.max_capacity} guests` : 'Flexible'}</span>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <Clock className="h-4 w-4 text-gold-600" />
            <div>
              <span className="block text-[10px] uppercase text-charcoal-400">Response</span>
              <span className="font-semibold text-charcoal">~{vendor.response_time_hours} hours</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content + Booking Sidebar */}
      <div className="mt-7 grid grid-cols-1 gap-7 lg:grid-cols-12">
        <div className="space-y-7 lg:col-span-8">
          {/* About */}
          <section className="luxury-card rounded-xl p-5">
            <h2 className="font-display text-2xl font-bold text-charcoal">About the Studio</h2>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-charcoal-600">
              {vendor.description || vendor.tagline}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {vendor.categories.map((cat) => (
                <Link
                  key={cat.id}
                  to={`/categories/${cat.slug}`}
                  className="rounded-full border border-gold-300 bg-gold-50 px-3 py-1 text-xs font-medium text-burgundy hover:bg-gold-100"
                >
                  {cat.name}
                </Link>
              ))}
            </div>
          </section>

          {/* Service Packages */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-2xl font-bold text-charcoal">Curated Service Packages</h2>
              {vendor.packages.length > 0 && (
                <div className="relative w-full sm:w-64">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-charcoal-400" />
                  <input
                    type="text"
                    value={pkgFilter}
                    onChange={(e) => setPkgFilter(e.target.value)}
                    placeholder="Filter packages or deliverables..."
                    className="input-luxury w-full py-1.5 pl-8 pr-3 text-xs"
                  />
                </div>
              )}
            </div>
            {vendor.packages.length === 0 ? (
              <div className="luxury-card rounded-xl p-5 text-sm text-charcoal-500">
                Custom packages available on quotation request.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {vendor.packages
                  .filter((pkg) => {
                    const q = pkgFilter.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      pkg.name.toLowerCase().includes(q) ||
                      (pkg.description || '').toLowerCase().includes(q) ||
                      (pkg.deliverables || []).some((d) => d.toLowerCase().includes(q))
                    );
                  })
                  .map((pkg) => (
                  <div
                    key={pkg.id}
                    className={`luxury-card flex flex-col rounded-xl p-5 ${
                      pkg.is_popular ? 'border-burgundy ring-1 ring-burgundy/20' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        {pkg.is_popular && (
                          <span className="mb-1 inline-block rounded-full bg-burgundy px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-gold-100">
                            Most Requested
                          </span>
                        )}
                        <h3 className="font-display text-xl font-bold text-charcoal">{pkg.name}</h3>
                      </div>
                      <span className="text-base font-bold text-burgundy">
                        {formatCurrency(pkg.price)}
                      </span>
                    </div>
                    {pkg.description && (
                      <p className="mt-1.5 text-xs text-charcoal-600">{pkg.description}</p>
                    )}
                    <ul className="mt-3 space-y-1.5 text-xs text-charcoal-700">
                      {(pkg.deliverables || []).map((d, idx) => (
                        <li key={idx} className="flex items-start gap-1.5">
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-forest" />
                          <span>{d}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-auto flex items-center justify-between border-t border-ivory-200 pt-3 text-[11px] text-charcoal-500">
                      <span>
                        {pkg.duration_hours ? `${pkg.duration_hours} hrs` : 'Full event'}
                        {pkg.max_guests ? ` • Up to ${pkg.max_guests} guests` : ''}
                      </span>
                      <Link
                        to={`/book/${vendor.id}?package=${pkg.id}`}
                        className="font-semibold text-burgundy hover:underline"
                      >
                        Select Package →
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Individual Services */}
          {vendor.services.length > 0 && (
            <section className="luxury-card rounded-xl p-5">
              <h2 className="font-display mb-3 text-2xl font-bold text-charcoal">Individual Service Offerings</h2>
              <div className="divide-y divide-ivory-200">
                {vendor.services.map((svc) => (
                  <div key={svc.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs">
                    <div>
                      <p className="font-semibold text-charcoal">{svc.name}</p>
                      {svc.description && <p className="text-charcoal-500">{svc.description}</p>}
                    </div>
                    <div className="text-right">
                      <span className="font-bold text-burgundy">{formatCurrency(svc.base_price)}</span>
                      <span className="ml-1 text-[11px] text-charcoal-400">({svc.price_unit.replace('_', ' ')})</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Portfolio Gallery */}
          <section>
            <h2 className="font-display mb-3 text-2xl font-bold text-charcoal">Portfolio Gallery</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {vendor.portfolio_images.map((img) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setLightboxImg(img)}
                  className="luxury-card group overflow-hidden rounded-xl text-left"
                >
                  <div className="aspect-[4/3] overflow-hidden bg-burgundy-900">
                    <img
                      src={resolveAssetUrl(img.image_url)}
                      alt={img.title}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                  <div className="p-2.5">
                    <p className="truncate text-xs font-semibold text-charcoal">{img.title}</p>
                    {img.event_type && (
                      <p className="text-[11px] text-charcoal-500">{img.event_type}</p>
                    )}
                  </div>
                </button>
              ))}
            </div>
          </section>

          {/* Availability Preview */}
          <section className="luxury-card rounded-xl p-5">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-burgundy" />
              <h2 className="font-display text-2xl font-bold text-charcoal">Upcoming Unavailable Dates</h2>
            </div>
            <p className="mt-1 text-xs text-charcoal-500">
              All other upcoming dates are open for inquiry and confirmed booking requests.
            </p>
            {blockedDates.length === 0 ? (
              <p className="mt-3 text-xs font-medium text-forest">
                Fully open across upcoming dates.
              </p>
            ) : (
              <div className="mt-3 flex flex-wrap gap-2">
                {blockedDates.map((d) => (
                  <span
                    key={d.id}
                    className="rounded-lg border border-burgundy-200 bg-burgundy-50 px-2.5 py-1 text-xs font-medium text-burgundy"
                  >
                    {d.date} ({d.status})
                  </span>
                ))}
              </div>
            )}
          </section>

          {/* Reviews */}
          <section className="luxury-card rounded-xl p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold text-charcoal">
                Client Reviews ({vendor.reviews.length})
              </h2>
            </div>
            {vendor.reviews.length === 0 ? (
              <p className="text-sm text-charcoal-500">
                No reviews published yet. Completed bookings can submit verified reviews.
              </p>
            ) : (
              <div className="space-y-4">
                {vendor.reviews.map((rev) => (
                  <div key={rev.id} className="border-b border-ivory-200 pb-4 last:border-0 last:pb-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-charcoal">{rev.customer_name}</span>
                          <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-gold-600">
                            {'★'.repeat(rev.rating)}
                          </span>
                        </div>
                        {rev.title && (
                          <p className="mt-0.5 text-xs font-semibold text-burgundy">{rev.title}</p>
                        )}
                      </div>
                      {user && (
                        <button
                          type="button"
                          onClick={() => setReportTarget({ type: 'review', id: rev.id })}
                          className="inline-flex items-center gap-1 text-[11px] text-charcoal-400 hover:text-burgundy"
                          title="Report review"
                        >
                          <Flag className="h-3 w-3" /> Report
                        </button>
                      )}
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-charcoal-700">{rev.comment}</p>
                    {rev.vendor_reply && (
                      <div className="mt-2.5 rounded-lg border-l-2 border-gold bg-ivory p-3 text-xs">
                        <span className="font-semibold text-burgundy">Studio Reply: </span>
                        <span className="text-charcoal-700">{rev.vendor_reply}</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Sticky Booking Sidebar */}
        <aside className="lg:col-span-4">
          <div className="luxury-card sticky top-20 space-y-4 rounded-2xl p-5 shadow-luxury">
            <div>
              <span className="text-xs uppercase tracking-wider text-charcoal-400">Starting Investment</span>
              <div className="mt-0.5 flex items-baseline gap-2">
                <span className="font-display text-3xl font-bold text-burgundy">
                  {formatCurrency(vendor.starting_price)}
                </span>
                <span className="text-xs text-charcoal-500">per celebration</span>
              </div>
            </div>

            <div className="space-y-2.5 border-t border-ivory-200 pt-4">
              {(!user || user.role === 'customer') && (
                <>
                  <Link
                    to={`/book/${vendor.id}`}
                    className="btn-primary w-full py-2.5 text-center"
                  >
                    Book This Studio
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      if (!user) return navigate('/login');
                      setQuoteModalOpen(true);
                    }}
                    className="btn-secondary w-full py-2.5"
                  >
                    Request Custom Quotation
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!user) return navigate('/login');
                      setMessageModalOpen(true);
                    }}
                    className="btn-forest w-full py-2.5"
                  >
                    <MessageSquare className="h-4 w-4" /> Message Studio
                  </button>
                </>
              )}
              {user && user.role !== 'customer' && (
                <p className="rounded-lg bg-ivory-200/70 p-3 text-xs text-charcoal-600">
                  Signed in as <strong>{user.role}</strong>. Sign in with a customer account to submit bookings or messages.
                </p>
              )}
            </div>

            <div className="border-t border-ivory-200 pt-3 text-xs text-charcoal-500 space-y-1">
              <p>Lead Contact: <strong className="text-charcoal">{vendor.owner_name}</strong></p>
              {vendor.address && <p>Address: {vendor.address}</p>}
              {vendor.instagram && <p>Instagram: {vendor.instagram}</p>}
            </div>

            {user && (
              <button
                type="button"
                onClick={() => setReportTarget({ type: 'vendor', id: vendor.id })}
                className="flex w-full items-center justify-center gap-1 pt-1 text-[11px] text-charcoal-400 hover:text-burgundy"
              >
                <Flag className="h-3 w-3" /> Report Studio Listing
              </button>
            )}
          </div>
        </aside>
      </div>

      {/* Lightbox Modal */}
      {lightboxImg && (() => {
        const imgs = vendor.portfolio_images || [];
        const idx = imgs.findIndex((i) => i.id === lightboxImg.id);
        const goPrev = () => idx >= 0 && setLightboxImg(imgs[(idx - 1 + imgs.length) % imgs.length]);
        const goNext = () => idx >= 0 && setLightboxImg(imgs[(idx + 1) % imgs.length]);
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/85 p-4" onClick={() => setLightboxImg(null)}>
            <div className="relative w-full max-w-3xl overflow-hidden rounded-2xl bg-ivory-50" onClick={(e) => e.stopPropagation()}>
              <div className="relative bg-charcoal">
                <img src={resolveAssetUrl(lightboxImg.image_url)} alt={lightboxImg.title} className="max-h-[70vh] w-full object-contain" />
                {imgs.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={goPrev}
                      aria-label="Previous portfolio photo"
                      className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-charcoal/75 p-2 text-ivory-50 hover:bg-burgundy"
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </button>
                    <button
                      type="button"
                      onClick={goNext}
                      aria-label="Next portfolio photo"
                      className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-charcoal/75 p-2 text-ivory-50 hover:bg-burgundy"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </button>
                  </>
                )}
              </div>
              <div className="flex items-center justify-between gap-3 p-4">
                <div>
                  <span className="text-[11px] font-medium text-burgundy">
                    Photo {idx + 1} of {imgs.length} • Use ← / → or Esc
                  </span>
                  <h3 className="font-display text-xl font-bold text-charcoal">{lightboxImg.title}</h3>
                  <p className="text-xs text-charcoal-600">{lightboxImg.caption}</p>
                </div>
                <button type="button" onClick={() => setLightboxImg(null)} className="btn-secondary px-3 py-1.5 text-xs">
                  Close
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Custom Quote Request Modal */}
      {quoteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/55 p-4 backdrop-blur-sm">
          <div className="luxury-card w-full max-w-md rounded-2xl p-6 shadow-elevated">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-display text-2xl font-bold text-charcoal">Request Custom Quote</h3>
              <button type="button" onClick={() => setQuoteModalOpen(false)}>
                <X className="h-4 w-4 text-charcoal-500" />
              </button>
            </div>
            <form onSubmit={handleRequestQuote} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium">Event Type *</label>
                <input type="text" required value={qEventType} onChange={(e) => setQEventType(e.target.value)} className="luxury-input" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium">Event Date</label>
                  <input type="date" value={qDate} onChange={(e) => setQDate(e.target.value)} className="luxury-input" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium">Guests</label>
                  <input type="number" min={1} value={qGuests} onChange={(e) => setQGuests(Number(e.target.value))} className="luxury-input" />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Location</label>
                <input type="text" value={qLocation} onChange={(e) => setQLocation(e.target.value)} className="luxury-input" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Requirements & Scope *</label>
                <textarea required minLength={5} rows={3} value={qNotes} onChange={(e) => setQNotes(e.target.value)} className="luxury-input" placeholder="Describe the deliverables, hours, or custom theme you need quoted..." />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setQuoteModalOpen(false)} className="btn-secondary">Cancel</button>
                <button type="submit" disabled={submittingQuote} className="btn-primary">
                  {submittingQuote ? 'Sending...' : 'Send Quote Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Message Vendor Modal */}
      {messageModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/55 p-4 backdrop-blur-sm">
          <div className="luxury-card w-full max-w-md rounded-2xl p-6 shadow-elevated">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-display text-2xl font-bold text-charcoal">Message {vendor.business_name}</h3>
              <button type="button" onClick={() => setMessageModalOpen(false)}>
                <X className="h-4 w-4 text-charcoal-500" />
              </button>
            </div>
            <form onSubmit={handleSendMessage} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium">Subject *</label>
                <input type="text" required value={msgSubject} onChange={(e) => setMsgSubject(e.target.value)} className="luxury-input" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Message *</label>
                <textarea required rows={4} value={msgText} onChange={(e) => setMsgText(e.target.value)} className="luxury-input" placeholder="Ask about dates, custom styling, or multi-day discounts..." />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setMessageModalOpen(false)} className="btn-secondary">Cancel</button>
                <button type="submit" disabled={sendingMsg} className="btn-forest">
                  {sendingMsg ? 'Sending...' : 'Send Message'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Report Modal */}
      {reportTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/55 p-4 backdrop-blur-sm">
          <div className="luxury-card w-full max-w-md rounded-2xl p-6 shadow-elevated">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-display text-2xl font-bold text-charcoal">Submit Report</h3>
              <button type="button" onClick={() => setReportTarget(null)}>
                <X className="h-4 w-4 text-charcoal-500" />
              </button>
            </div>
            <form onSubmit={handleSubmitReport} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium">Reason *</label>
                <input type="text" required value={repReason} onChange={(e) => setRepReason(e.target.value)} className="luxury-input" placeholder="e.g. Inaccurate pricing or inappropriate content" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Details</label>
                <textarea rows={3} value={repDetails} onChange={(e) => setRepDetails(e.target.value)} className="luxury-input" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setReportTarget(null)} className="btn-secondary">Cancel</button>
                <button type="submit" className="btn-primary">Submit Report</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
