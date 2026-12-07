import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BadgeCheck,
  Calendar,
  FileSpreadsheet,
  MapPin,
  Scale,
  Search,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { api, formatCurrency, resolveAssetUrl } from '../api/client';
import { Category, VendorCard as VendorCardType } from '../types';
import { VendorCard } from '../components/VendorCard';
import { useAuth } from '../context/AuthContext';

export function LandingPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [searchQ, setSearchQ] = useState('');
  const [city, setCity] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [featuredVendors, setFeaturedVendors] = useState<VendorCardType[]>([]);
  const [recentlyViewed, setRecentlyViewed] = useState<VendorCardType[]>([]);
  const [overview, setOverview] = useState<{
    approved_vendors: number;
    verified_vendors: number;
    categories_count: number;
    completed_celebrations: number;
    announcement_banner?: string | null;
  } | null>(null);
  const [cityHubs, setCityHubs] = useState<
    Array<{ city: string; vendor_count: number; verified_count: number; avg_starting_price: number }>
  >([]);
  const [loading, setLoading] = useState(true);
  const [dismissedBanner, setDismissedBanner] = useState<string>(() => {
    try {
      return sessionStorage.getItem('eventsphere_dismissed_banner') || '';
    } catch {
      return '';
    }
  });

  const handleDismissBanner = () => {
    if (!overview?.announcement_banner) return;
    setDismissedBanner(overview.announcement_banner);
    try {
      sessionStorage.setItem('eventsphere_dismissed_banner', overview.announcement_banner);
    } catch {
      // Ignore storage quota errors cleanly
    }
  };

  useEffect(() => {
    Promise.all([
      api.get<Category[]>('/categories'),
      api.get<{ items: VendorCardType[] }>('/vendors?featured_only=true&limit=6'),
      api.get<any>('/public/overview'),
      api.get<{ cities: Array<{ city: string; vendor_count: number; verified_count: number; avg_starting_price: number }> }>('/public/stats').catch(() => ({ cities: [] })),
    ])
      .then(([cats, vRes, ov, pubStats]) => {
        setCategories(cats);
        setFeaturedVendors(vRes.items);
        setOverview(ov);
        setCityHubs(pubStats?.cities || []);
      })
      .finally(() => setLoading(false));

    if (user?.role === 'customer') {
      api
        .get<VendorCardType[]>('/vendors/recently-viewed')
        .then(setRecentlyViewed)
        .catch(() => {});
    }
  }, [user]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchQ.trim()) params.set('q', searchQ.trim());
    if (city.trim()) params.set('location', city.trim());
    navigate(`/vendors?${params.toString()}`);
  };

  return (
    <div>
      {/* Announcement Ribbon */}
      {overview?.announcement_banner && dismissedBanner !== overview.announcement_banner && (
        <div
          role="region"
          aria-label="Platform Announcement"
          className="relative border-b border-gold-300/60 bg-burgundy px-10 py-2 text-center text-xs font-medium text-gold-100"
        >
          <span className="inline-flex flex-wrap items-center justify-center gap-2">
            <Sparkles className="h-3.5 w-3.5 text-gold" />
            <span>{overview.announcement_banner}</span>
            <Link
              to="/explore"
              className="underline decoration-gold-300/80 underline-offset-2 hover:text-white"
            >
              Browse Studios
            </Link>
          </span>
          <button
            type="button"
            onClick={handleDismissBanner}
            aria-label="Dismiss announcement"
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-gold-200 transition hover:bg-burgundy-700 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Editorial Hero */}
      <section className="relative overflow-hidden border-b border-[#e4d7c3] bg-gradient-to-br from-ivory-50 via-ivory to-[#efe4d4] py-12 lg:py-16">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-gold-300 bg-gold-50 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-burgundy">
              <Sparkles className="h-3.5 w-3.5 text-gold-600" />
              Luxury Event Artisan Marketplace
            </div>
            <h1 className="font-display text-4xl font-bold leading-[1.08] tracking-tight text-charcoal sm:text-5xl">
              Every Celebration Deserves{' '}
              <span className="italic text-burgundy">Perfection.</span>
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-charcoal-600 sm:text-base">
              Discover verified wedding photographers, bespoke mandap designers, heritage venues,
              culinary ateliers, and live ensembles. Compare packages side-by-side, check real
              availability, and lock custom quotations in one refined workspace.
            </p>

            {/* Search Bar */}
            <form
              onSubmit={handleSearchSubmit}
              className="luxury-card mt-6 flex flex-col gap-2 rounded-xl p-2 sm:flex-row sm:items-center"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal-400" />
                <input
                  type="text"
                  value={searchQ}
                  onChange={(e) => setSearchQ(e.target.value)}
                  placeholder="Photography, floral decor, Sufi band..."
                  className="w-full rounded-lg bg-transparent py-2 pl-9 pr-3 text-sm text-charcoal placeholder:text-charcoal-400 focus:outline-none"
                />
              </div>
              <div className="h-6 w-px bg-ivory-300 hidden sm:block" />
              <div className="relative sm:w-44">
                <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-burgundy" />
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="City (e.g. Udaipur)"
                  className="w-full rounded-lg bg-transparent py-2 pl-9 pr-3 text-sm text-charcoal placeholder:text-charcoal-400 focus:outline-none"
                />
              </div>
              <button type="submit" className="btn-primary shrink-0 px-5 py-2.5">
                Discover Studios
              </button>
            </form>

            {/* Live Marketplace Stats */}
            <div className="mt-6 grid grid-cols-3 gap-4 border-t border-[#e2d4c0] pt-5 sm:max-w-lg">
              <div>
                <p className="font-display text-2xl font-bold text-burgundy">
                  {overview?.approved_vendors ?? 15}+
                </p>
                <p className="text-xs text-charcoal-500">Approved Studios</p>
              </div>
              <div>
                <p className="font-display text-2xl font-bold text-forest">
                  {overview?.categories_count ?? 15}
                </p>
                <p className="text-xs text-charcoal-500">Artisan Categories</p>
              </div>
              <div>
                <p className="font-display text-2xl font-bold text-charcoal">
                  {overview?.verified_vendors ?? 14}
                </p>
                <p className="text-xs text-charcoal-500">Verified Partners</p>
              </div>
            </div>
          </div>

          {/* Editorial Right Showcase Card */}
          <div className="lg:col-span-5">
            <div className="luxury-card relative overflow-hidden rounded-2xl border-gold-300/70 p-4 shadow-elevated">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-3">
                  <div className="overflow-hidden rounded-xl bg-burgundy-900">
                    <img
                      src={resolveAssetUrl('/uploads/samples/cat_wedding-photography.svg')}
                      alt="Wedding Photography"
                      className="aspect-[4/3] w-full object-cover"
                    />
                  </div>
                  <div className="rounded-xl bg-burgundy p-4 text-ivory-50">
                    <p className="text-[11px] uppercase tracking-widest text-gold-200">
                      Transparent Booking
                    </p>
                    <p className="font-display mt-1 text-lg font-semibold">
                      Itemized Custom Quotes
                    </p>
                    <p className="mt-1 text-xs text-ivory-200">
                      Compare proposals, optional add-ons, taxes, and expiry dates cleanly.
                    </p>
                  </div>
                </div>
                <div className="space-y-3 pt-5">
                  <div className="rounded-xl border border-gold-200 bg-ivory-50 p-4">
                    <div className="flex items-center gap-1.5 text-forest">
                      <BadgeCheck className="h-4 w-4" />
                      <span className="text-xs font-semibold">Availability Guard</span>
                    </div>
                    <p className="mt-1 text-xs text-charcoal-600">
                      Zero double-bookings with live vendor calendar conflict checks.
                    </p>
                  </div>
                  <div className="overflow-hidden rounded-xl bg-forest-700">
                    <img
                      src={resolveAssetUrl('/uploads/samples/cat_wedding-decorations.svg')}
                      alt="Wedding Decorations"
                      className="aspect-[4/3] w-full object-cover"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Curated 15 Categories */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <span className="text-xs font-semibold uppercase tracking-widest text-burgundy">
              15 Specialized Disciplines
            </span>
            <h2 className="font-display mt-1 text-3xl font-bold text-charcoal">
              Browse by Craft & Category
            </h2>
          </div>
          <Link to="/categories" className="btn-secondary text-xs">
            Explore All Categories <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {Array.from({ length: 10 }).map((_, idx) => (
              <div key={idx} className="h-28 animate-pulse rounded-xl bg-ivory-200" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                to={`/categories/${cat.slug}`}
                className="luxury-card group flex flex-col justify-between rounded-xl p-3.5 transition-all hover:-translate-y-0.5 hover:border-burgundy/40 hover:shadow-luxury"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-burgundy">
                    {cat.vendor_count} Studio{cat.vendor_count === 1 ? '' : 's'}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-charcoal-400 transition-transform group-hover:translate-x-0.5 group-hover:text-burgundy" />
                </div>
                <div className="mt-3">
                  <h3 className="font-display text-lg font-semibold text-charcoal group-hover:text-burgundy">
                    {cat.name}
                  </h3>
                  {cat.description && (
                    <p className="mt-0.5 line-clamp-2 text-[11px] text-charcoal-500">
                      {cat.description}
                    </p>
                  )}
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Featured Studios */}
      <section className="border-y border-[#e4d7c3] bg-ivory-50/70 py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <span className="text-xs font-semibold uppercase tracking-widest text-forest">
                Editor’s Selection
              </span>
              <h2 className="font-display mt-1 text-3xl font-bold text-charcoal">
                Featured Verified Studios
              </h2>
            </div>
            <Link to="/vendors" className="btn-primary text-xs">
              View Full Directory <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featuredVendors.map((v) => (
              <VendorCard key={v.id} vendor={v} />
            ))}
          </div>
        </div>
      </section>

      {/* Regional Celebration Hubs */}
      {cityHubs.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <span className="text-xs font-semibold uppercase tracking-widest text-burgundy">
                Destination Network
              </span>
              <h2 className="font-display mt-1 text-3xl font-bold text-charcoal">
                Regional Celebration Hubs
              </h2>
            </div>
            <Link to="/vendors" className="text-xs font-semibold text-burgundy hover:underline">
              Browse All Cities →
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {cityHubs.slice(0, 6).map((hub) => (
              <Link
                key={hub.city}
                to={`/vendors?location=${encodeURIComponent(hub.city)}`}
                className="luxury-card group rounded-xl p-4 transition-all hover:border-burgundy"
              >
                <div className="flex items-center justify-between">
                  <MapPin className="h-4 w-4 text-burgundy" />
                  <span className="rounded-full bg-gold-50 px-2 py-0.5 text-[10px] font-semibold text-burgundy">
                    {hub.vendor_count} studios
                  </span>
                </div>
                <h3 className="font-display mt-2 text-lg font-bold text-charcoal group-hover:text-burgundy">
                  {hub.city}
                </h3>
                <p className="mt-0.5 text-[11px] text-charcoal-500">
                  {hub.verified_count} verified • avg {formatCurrency(hub.avg_starting_price)}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Recently Viewed (if customer has history) */}
      {recentlyViewed.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pt-10 sm:px-6">
          <h2 className="font-display mb-4 text-2xl font-bold text-charcoal">
            Recently Viewed Studios
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {recentlyViewed.slice(0, 4).map((v) => (
              <VendorCard key={v.id} vendor={v} />
            ))}
          </div>
        </section>
      )}

      {/* How EventSphere Works */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="mb-8 text-center">
          <span className="text-xs font-semibold uppercase tracking-widest text-burgundy">
            Seamless Planning Workflow
          </span>
          <h2 className="font-display mt-1 text-3xl font-bold text-charcoal">
            From Discovery to Celebration Day
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: <Search className="h-5 w-5" />,
              title: '1. Curated Discovery',
              desc: 'Filter verified vendors by city, budget, rating, experience, and live calendar availability.',
            },
            {
              icon: <Scale className="h-5 w-5" />,
              title: '2. Side-by-Side Compare',
              desc: 'Compare up to 4 studios across pricing, packages, guest capacity, and client reviews.',
            },
            {
              icon: <FileSpreadsheet className="h-5 w-5" />,
              title: '3. Bespoke Quotations',
              desc: 'Request tailored proposals with itemized services, optional add-ons, discounts, and taxes.',
            },
            {
              icon: <Calendar className="h-5 w-5" />,
              title: '4. Confirmed Booking',
              desc: 'Lock your event date safely, message your vendor directly, and track milestones.',
            },
          ].map((step) => (
            <div key={step.title} className="luxury-card rounded-xl p-5">
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-burgundy-50 text-burgundy">
                {step.icon}
              </div>
              <h3 className="font-display text-xl font-semibold text-charcoal">{step.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-charcoal-600">{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Vendor Partner CTA */}
      <section className="mx-auto max-w-7xl px-4 pb-6 sm:px-6">
        <div className="overflow-hidden rounded-2xl bg-gradient-to-r from-burgundy via-burgundy-700 to-charcoal p-7 text-ivory-50 shadow-elevated sm:p-10">
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div className="max-w-xl">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-gold">
                <Star className="h-3.5 w-3.5 fill-gold" /> For Event Professionals
              </div>
              <h2 className="font-display mt-2 text-3xl font-bold">
                Showcase Your Craft on EventSphere
              </h2>
              <p className="mt-2 text-sm text-ivory-200">
                Create your studio profile, manage service packages, upload portfolio photography,
                send itemized quotes, and prevent date conflicts with our vendor workspace.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/vendor/register"
                className="rounded-lg bg-gold px-5 py-2.5 text-sm font-semibold text-charcoal hover:bg-gold-300 transition-colors"
              >
                Register Your Studio
              </Link>
              <Link
                to="/vendors"
                className="rounded-lg border border-gold/50 px-5 py-2.5 text-sm font-medium text-ivory-50 hover:bg-white/10 transition-colors"
              >
                Explore Marketplace
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
