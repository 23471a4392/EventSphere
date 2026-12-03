import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { api } from '../api/client';
import { VendorCard as VendorCardType } from '../types';
import { VendorCard } from '../components/VendorCard';
import { EmptyState } from '../components/EmptyState';
import { useMarketplace } from '../context/MarketplaceContext';

export function FavoritesPage() {
  const { favoriteIds } = useMarketplace();
  const [vendors, setVendors] = useState<VendorCardType[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .get<VendorCardType[]>('/favorites')
      .then(setVendors)
      .finally(() => setLoading(false));
  }, [favoriteIds.length]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6 border-b border-[#e4d7c3] pb-5">
        <span className="text-xs font-semibold uppercase tracking-widest text-burgundy">
          Personal Shortlist
        </span>
        <h1 className="font-display mt-1 text-3xl font-bold text-charcoal">
          Favorites & Wishlist
        </h1>
        <p className="mt-1 text-sm text-charcoal-600">
          Your saved studios ready for side-by-side comparison or booking.
        </p>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-72 animate-pulse rounded-xl bg-ivory-200" />
          ))}
        </div>
      ) : vendors.length === 0 ? (
        <EmptyState
          icon={<Heart className="h-5 w-5" />}
          title="Your wishlist is empty"
          description="Tap the heart icon on any vendor studio to save them here for easy comparison."
          action={
            <Link to="/vendors" className="btn-primary text-xs">
              Discover Studios
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {vendors.map((v) => (
            <VendorCard key={v.id} vendor={v} />
          ))}
        </div>
      )}
    </div>
  );
}
