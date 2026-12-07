import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Bookmark, Filter, RotateCcw, Search, SlidersHorizontal, Trash2 } from 'lucide-react';
import { api, formatCurrency } from '../api/client';
import { Category, VendorCard as VendorCardType } from '../types';
import { VendorCard } from '../components/VendorCard';
import { EmptyState } from '../components/EmptyState';

interface SavedFilterPreset {
  id: string;
  label: string;
  q: string;
  location: string;
  categoryFilter: string;
  minBudget: string;
  maxBudget: string;
  minRating: string;
  minExperience: string;
  verifiedOnly: boolean;
  sort: string;
}

const PRESETS_KEY = 'eventsphere_saved_filters';

export function ExploreVendorsPage() {
  const { slug } = useParams<{ slug?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();

  const [categories, setCategories] = useState<Category[]>([]);
  const [activeCategory, setActiveCategory] = useState<Category | null>(null);
  const [categoryStats, setCategoryStats] = useState<{
    approved_vendors: number;
    verified_vendors: number;
    min_starting_price: number;
    avg_starting_price: number;
    max_starting_price: number;
    avg_rating: number;
  } | null>(null);
  const [vendors, setVendors] = useState<VendorCardType[]>([]);
  const [availableCities, setAvailableCities] = useState<string[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Filter states initialized from URL
  const [q, setQ] = useState(searchParams.get('q') || '');
  const [location, setLocation] = useState(searchParams.get('location') || '');
  const [categoryFilter, setCategoryFilter] = useState(slug || searchParams.get('category') || '');
  const [minBudget, setMinBudget] = useState(searchParams.get('min_budget') || '');
  const [maxBudget, setMaxBudget] = useState(searchParams.get('max_budget') || '');
  const [minRating, setMinRating] = useState(searchParams.get('min_rating') || '');
  const [availableDate, setAvailableDate] = useState(searchParams.get('available_date') || '');
  const [minExperience, setMinExperience] = useState(searchParams.get('min_experience') || '');
  const [verifiedOnly, setVerifiedOnly] = useState(searchParams.get('verified_only') === 'true');
  const [sort, setSort] = useState(searchParams.get('sort') || 'recommended');
  const [page, setPage] = useState(Number(searchParams.get('page') || 1));
  const [presetName, setPresetName] = useState('');
  const [savedPresets, setSavedPresets] = useState<SavedFilterPreset[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(PRESETS_KEY) || '[]');
    } catch {
      return [];
    }
  });

  useEffect(() => {
    setCategoryFilter(slug || searchParams.get('category') || '');
  }, [slug, searchParams]);

  useEffect(() => {
    api.get<Category[]>('/categories').then(setCategories).catch(() => {});
    if (slug) {
      api.get<Category>(`/categories/${slug}`).then(setActiveCategory).catch(() => setActiveCategory(null));
      api
        .get<any>(`/categories/${slug}/stats`)
        .then(setCategoryStats)
        .catch(() => setCategoryStats(null));
    } else {
      setActiveCategory(null);
      setCategoryStats(null);
    }
  }, [slug]);

  const fetchVendors = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set('q', q.trim());
      if (location.trim()) params.set('location', location.trim());
      if (categoryFilter) params.set('category', categoryFilter);
      if (minBudget) params.set('min_budget', minBudget);
      if (maxBudget) params.set('max_budget', maxBudget);
      if (minRating) params.set('min_rating', minRating);
      if (availableDate) params.set('available_date', availableDate);
      if (minExperience) params.set('min_experience', minExperience);
      if (verifiedOnly) params.set('verified_only', 'true');
      params.set('sort', sort);
      params.set('page', String(page));
      params.set('limit', '9');

      const res = await api.get<{
        items: VendorCardType[];
        total: number;
        total_pages: number;
        available_cities: string[];
      }>(`/vendors?${params.toString()}`);

      setVendors(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
      setAvailableCities(res.available_cities || []);
    } catch (err: any) {
      setError(err.message || 'Could not load vendors.');
    } finally {
      setLoading(false);
    }
  }, [q, location, categoryFilter, minBudget, maxBudget, minRating, availableDate, minExperience, verifiedOnly, sort, page]);

  useEffect(() => {
    fetchVendors();
  }, [fetchVendors]);

  const applyPricePreset = (minV: string, maxV: string) => {
    setMinBudget(minV);
    setMaxBudget(maxV);
    setPage(1);
  };

  const resetAll = () => {
    setQ('');
    setLocation('');
    if (!slug) setCategoryFilter('');
    setMinBudget('');
    setMaxBudget('');
    setMinRating('');
    setAvailableDate('');
    setMinExperience('');
    setVerifiedOnly(false);
    setSort('recommended');
    setPage(1);
    setSearchParams({});
  };

  const persistPresets = (next: SavedFilterPreset[]) => {
    setSavedPresets(next);
    try {
      localStorage.setItem(PRESETS_KEY, JSON.stringify(next));
    } catch {
      // ignore storage limits
    }
  };

  const handleSavePreset = (e: React.FormEvent) => {
    e.preventDefault();
    const label = presetName.trim() || `${location || 'All Cities'} ${verifiedOnly ? 'Verified' : 'Studios'}`.trim();
    const item: SavedFilterPreset = {
      id: `${Date.now()}`,
      label,
      q,
      location,
      categoryFilter,
      minBudget,
      maxBudget,
      minRating,
      minExperience,
      verifiedOnly,
      sort,
    };
    persistPresets([item, ...savedPresets].slice(0, 6));
    setPresetName('');
  };

  const applySavedPreset = (preset: SavedFilterPreset) => {
    setQ(preset.q);
    setLocation(preset.location);
    if (!slug) setCategoryFilter(preset.categoryFilter);
    setMinBudget(preset.minBudget);
    setMaxBudget(preset.maxBudget);
    setMinRating(preset.minRating);
    setMinExperience(preset.minExperience);
    setVerifiedOnly(preset.verifiedOnly);
    setSort(preset.sort);
    setPage(1);
  };

  const FilterPanel = (
    <div className="luxury-card space-y-4 rounded-xl p-4">
      <div className="flex items-center justify-between border-b border-ivory-200 pb-2.5">
        <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-burgundy">
          <Filter className="h-3.5 w-3.5" /> Refine Studios
        </span>
        <button
          type="button"
          onClick={resetAll}
          className="inline-flex items-center gap-1 text-[11px] font-medium text-charcoal-500 hover:text-burgundy"
        >
          <RotateCcw className="h-3 w-3" /> Reset
        </button>
      </div>

      {/* Search */}
      <div>
        <label className="mb-1 block text-xs font-medium text-charcoal-700">Keyword</label>
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-charcoal-400" />
          <input
            type="text"
            value={q}
            onChange={(e) => { setQ(e.target.value); setPage(1); }}
            placeholder="Studio name, style..."
            className="luxury-input pl-8 text-xs"
          />
        </div>
      </div>

      {/* Category */}
      {!slug && (
        <div>
          <label className="mb-1 block text-xs font-medium text-charcoal-700">Service Category</label>
          <select
            value={categoryFilter}
            onChange={(e) => { setCategoryFilter(e.target.value); setPage(1); }}
            className="luxury-input text-xs"
          >
            <option value="">All 15 Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.slug}>
                {c.name} ({c.vendor_count})
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Location */}
      <div>
        <label className="mb-1 block text-xs font-medium text-charcoal-700">City / Location</label>
        <select
          value={location}
          onChange={(e) => { setLocation(e.target.value); setPage(1); }}
          className="luxury-input text-xs"
        >
          <option value="">All Cities</option>
          {availableCities.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      {/* Availability Date */}
      <div>
        <label className="mb-1 block text-xs font-medium text-charcoal-700">Event Date Availability</label>
        <input
          type="date"
          value={availableDate}
          onChange={(e) => { setAvailableDate(e.target.value); setPage(1); }}
          className="luxury-input text-xs"
        />
      </div>

      {/* Price Range Presets & Min/Max Budget */}
      <div>
        <label className="mb-1.5 block text-xs font-medium text-charcoal-700">Budget / Price Range (INR)</label>
        <div className="mb-2 flex flex-wrap gap-1.5">
          {[
            { label: 'Under 50k', min: '', max: '50000' },
            { label: '50k–1.5L', min: '50000', max: '150000' },
            { label: '1.5L+', min: '150000', max: '' },
          ].map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => applyPricePreset(preset.min, preset.max)}
              className={`rounded-md border px-2 py-1 text-[11px] font-medium ${
                minBudget === preset.min && maxBudget === preset.max
                  ? 'border-burgundy bg-burgundy text-ivory-50'
                  : 'border-[#dfd2be] bg-ivory text-charcoal hover:border-burgundy/40'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min={0}
            value={minBudget}
            onChange={(e) => { setMinBudget(e.target.value); setPage(1); }}
            placeholder="Min ₹"
            className="luxury-input text-xs"
          />
          <input
            type="number"
            min={0}
            value={maxBudget}
            onChange={(e) => { setMaxBudget(e.target.value); setPage(1); }}
            placeholder="Max ₹"
            className="luxury-input text-xs"
          />
        </div>
      </div>

      {/* Rating */}
      <div>
        <label className="mb-1 block text-xs font-medium text-charcoal-700">Minimum Rating</label>
        <select
          value={minRating}
          onChange={(e) => { setMinRating(e.target.value); setPage(1); }}
          className="luxury-input text-xs"
        >
          <option value="">Any Rating</option>
          <option value="4.5">4.5★ & above</option>
          <option value="4">4.0★ & above</option>
          <option value="3">3.0★ & above</option>
        </select>
      </div>

      {/* Experience */}
      <div>
        <label className="mb-1 block text-xs font-medium text-charcoal-700">Minimum Experience (Years)</label>
        <select
          value={minExperience}
          onChange={(e) => { setMinExperience(e.target.value); setPage(1); }}
          className="luxury-input text-xs"
        >
          <option value="">Any Experience</option>
          <option value="3">3+ Years</option>
          <option value="5">5+ Years</option>
          <option value="10">10+ Years</option>
          <option value="15">15+ Years</option>
        </select>
      </div>

      {/* Verified Only */}
      <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-ivory-200 bg-ivory p-2.5 text-xs font-medium text-charcoal">
        <input
          type="checkbox"
          checked={verifiedOnly}
          onChange={(e) => { setVerifiedOnly(e.target.checked); setPage(1); }}
          className="h-4 w-4 accent-burgundy"
        />
        <span>Verified Studios Only</span>
      </label>

      {/* Save Filter Preset */}
      <div className="border-t border-ivory-200 pt-3">
        <span className="mb-1.5 flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-charcoal-500">
          <Bookmark className="h-3 w-3 text-burgundy" /> Saved Presets
        </span>
        <form onSubmit={handleSavePreset} className="flex gap-1.5">
          <input
            type="text"
            value={presetName}
            onChange={(e) => setPresetName(e.target.value)}
            placeholder="Name current filter..."
            className="luxury-input text-xs"
          />
          <button type="submit" className="btn-secondary shrink-0 px-2.5 text-xs">
            Save
          </button>
        </form>
        {savedPresets.length > 0 && (
          <div className="mt-2 space-y-1.5">
            {savedPresets.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between gap-1 rounded-lg border border-ivory-200 bg-ivory px-2.5 py-1.5 text-[11px]"
              >
                <button
                  type="button"
                  onClick={() => applySavedPreset(p)}
                  className="truncate font-medium text-burgundy hover:underline"
                >
                  {p.label}
                </button>
                <button
                  type="button"
                  aria-label={`Delete preset ${p.label}`}
                  onClick={() => persistPresets(savedPresets.filter((x) => x.id !== p.id))}
                  className="text-charcoal-400 hover:text-burgundy"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-[#e4d7c3] pb-5">
        <div>
          {slug && (
            <Link to="/categories" className="text-xs font-medium text-burgundy hover:underline">
              ← All Categories
            </Link>
          )}
          <h1 className="font-display mt-1 text-3xl font-bold text-charcoal sm:text-4xl">
            {activeCategory ? activeCategory.name : 'Explore Curated Vendors'}
          </h1>
          <p className="mt-1 text-sm text-charcoal-600">
            {activeCategory?.description ||
              'Discover, filter, and compare trusted event professionals tailored to your celebration.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen((o) => !o)}
            className="btn-secondary text-xs lg:hidden"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Filters
          </button>

          <select
            aria-label="Sort vendors"
            value={sort}
            onChange={(e) => { setSort(e.target.value); setPage(1); }}
            className="luxury-input w-48 text-xs"
          >
            <option value="recommended">Sort: Recommended</option>
            <option value="highest_rated">Highest Rated</option>
            <option value="lowest_price">Lowest Price</option>
            <option value="highest_price">Highest Price</option>
            <option value="most_reviewed">Most Reviewed</option>
          </select>
        </div>
      </div>

      {/* Category Benchmarks Strip */}
      {slug && categoryStats && (
        <div className="luxury-card mb-6 grid grid-cols-2 gap-4 rounded-xl bg-ivory-50 p-4 text-xs sm:grid-cols-4">
          <div>
            <span className="block text-[10px] uppercase tracking-wider text-charcoal-400">
              Approved / Verified
            </span>
            <span className="font-display text-lg font-bold text-burgundy">
              {categoryStats.approved_vendors} Studios ({categoryStats.verified_vendors} Verified)
            </span>
          </div>
          <div>
            <span className="block text-[10px] uppercase tracking-wider text-charcoal-400">
              Starting Price Range
            </span>
            <span className="font-display text-lg font-bold text-charcoal">
              {formatCurrency(categoryStats.min_starting_price)} –{' '}
              {formatCurrency(categoryStats.max_starting_price)}
            </span>
          </div>
          <div>
            <span className="block text-[10px] uppercase tracking-wider text-charcoal-400">
              Category Benchmark Avg
            </span>
            <span className="font-display text-lg font-bold text-forest">
              {formatCurrency(categoryStats.avg_starting_price)}
            </span>
          </div>
          <div>
            <span className="block text-[10px] uppercase tracking-wider text-charcoal-400">
              Mean Client Rating
            </span>
            <span className="font-display text-lg font-bold text-charcoal">
              {categoryStats.avg_rating > 0 ? `${categoryStats.avg_rating.toFixed(1)} ★` : 'New Category'}
            </span>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Sidebar Filters */}
        <aside className={`${mobileFiltersOpen ? 'block' : 'hidden'} lg:col-span-3 lg:block`}>
          {FilterPanel}
        </aside>

        {/* Results Grid */}
        <div className="lg:col-span-9">
          {availableCities.length > 0 && (
            <div className="mb-3 flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-[11px] font-semibold uppercase tracking-wider text-charcoal-400">
                Quick City:
              </span>
              <button
                type="button"
                onClick={() => { setLocation(''); setPage(1); }}
                className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  !location
                    ? 'bg-burgundy text-ivory-50'
                    : 'border border-[#dfd2be] bg-ivory-50 text-charcoal-600 hover:border-burgundy'
                }`}
              >
                All Cities
              </button>
              {availableCities.slice(0, 6).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => { setLocation(c); setPage(1); }}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    location === c
                      ? 'bg-burgundy text-ivory-50'
                      : 'border border-[#dfd2be] bg-ivory-50 text-charcoal-600 hover:border-burgundy'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          )}

          <div className="mb-3 flex items-center justify-between text-xs text-charcoal-500">
            <span>
              Showing <strong className="text-charcoal">{vendors.length}</strong> of{' '}
              <strong className="text-charcoal">{total}</strong> approved studio{total === 1 ? '' : 's'}
            </span>
          </div>

          {error ? (
            <div className="luxury-card rounded-xl p-6 text-center text-sm text-burgundy">
              {error}
            </div>
          ) : loading ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-80 animate-pulse rounded-xl bg-ivory-200" />
              ))}
            </div>
          ) : vendors.length === 0 ? (
            <EmptyState
              icon={<Search className="h-5 w-5" />}
              title="No matching studios found"
              description="Try widening your budget, removing the date restriction, or exploring another city."
              action={
                <button type="button" onClick={resetAll} className="btn-primary text-xs">
                  Reset All Filters
                </button>
              }
            />
          ) : (
            <>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {vendors.map((v) => (
                  <VendorCard key={v.id} vendor={v} />
                ))}
              </div>

              {totalPages > 1 && (
                <div className="mt-6 flex items-center justify-center gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => p - 1)}
                    className="btn-secondary px-3 py-1.5 text-xs"
                  >
                    Previous
                  </button>
                  <span className="text-xs text-charcoal-600">
                    Page {page} of {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => p + 1)}
                    className="btn-secondary px-3 py-1.5 text-xs"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
