import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Scale, Search } from 'lucide-react';
import { api } from '../api/client';
import { VendorCard as VendorCardType } from '../types';
import { VendorCard } from '../components/VendorCard';
import { EmptyState } from '../components/EmptyState';
import { useMarketplace } from '../context/MarketplaceContext';

export function FavoritesPage() {
  const { favoriteIds, compareIds } = useMarketplace();
  const [vendors, setVendors] = useState<VendorCardType[]>([]);
  const [searchQ, setSearchQ] = useState('');
  const [cityFilter, setCityFilter] = useState('All');
  const [loading, setLoading] = useState(true);

  const cities = useMemo(
    () => Array.from(new Set(vendors.map((v) => v.city).filter(Boolean))).sort(),
    [vendors]
  );

  const filteredVendors = useMemo(() => {
    const q = searchQ.trim().toLowerCase();
    return vendors.filter((v) => {
      if (cityFilter !== 'All' && v.city !== cityFilter) return false;
      if (!q) return true;
      return (
        v.business_name.toLowerCase().includes(q) ||
        (v.tagline || '').toLowerCase().includes(q) ||
        v.city.toLowerCase().includes(q)
      );
    });
  }, [vendors, searchQ, cityFilter]);

  useEffect(() => {
    setLoading(true);
    api
      .get<VendorCardType[]>('/favorites')
      .then(setVendors)
      .finally(() => setLoading(false));
  }, [favoriteIds.length]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-[#e4d7c3] pb-5">
        <div>
          <span className="text-xs font-semibold uppercase tracking-widest text-burgundy">
            Personal Shortlist
          </span>
          <h1 className="font-display mt-1 text-3xl font-bold text-charcoal">
            Favorites & Wishlist ({vendors.length})
          </h1>
          <p className="mt-1 text-sm text-charcoal-600">
            Your saved studios ready for side-by-side comparison or booking.
          </p>
        </div>
        {compareIds.length > 0 && (
          <Link to="/compare" className="btn-secondary text-xs">
            <Scale className="h-3.5 w-3.5" /> Compare Shortlist ({compareIds.length})
          </Link>
        )}
      </div>

      {!loading && vendors.length > 0 && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {['All', ...cities].map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCityFilter(c)}
                className={`rounded-full border px-3 py-1 text-xs font-medium ${
                  cityFilter === c
                    ? 'border-burgundy bg-burgundy text-ivory-50'
                    : 'border-[#dfd2be] bg-ivory-50 text-charcoal-600'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
          <div className="relative w-64">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-charcoal-400" />
            <input
              type="search"
              value={searchQ}
              onChange={(e) => setSearchQ(e.target.value)}
              placeholder="Search saved studios..."
              className="luxury-input pl-8 text-xs"
            />
          </div>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-72 animate-pulse rounded-xl bg-ivory-200" />
          ))}
        </div>
      ) : filteredVendors.length === 0 ? (
        <EmptyState
          icon={<Heart className="h-5 w-5" />}
          title={vendors.length === 0 ? 'Your wishlist is empty' : 'No saved studios match this filter'}
          description={
            vendors.length === 0
              ? 'Tap the heart icon on any vendor studio to save them here for easy comparison.'
              : 'Try clearing the city pill or search text.'
          }
          action={
            <Link to="/vendors" className="btn-primary text-xs">
              Discover Studios
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredVendors.map((v) => (
            <VendorCard key={v.id} vendor={v} />
          ))}
        </div>
      )}
    </div>
  );
}
