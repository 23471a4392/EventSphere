import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Compass, Search } from 'lucide-react';
import { api, resolveAssetUrl } from '../api/client';
import { Category } from '../types';

export function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [searchQ, setSearchQ] = useState('');
  const [sortBy, setSortBy] = useState<'order' | 'studios' | 'alpha'>('order');
  const [loading, setLoading] = useState(true);

  const visibleCategories = useMemo(() => {
    const q = searchQ.trim().toLowerCase();
    const list = categories.filter((c) => {
      if (!q) return true;
      return c.name.toLowerCase().includes(q) || (c.description || '').toLowerCase().includes(q);
    });
    if (sortBy === 'studios') return [...list].sort((a, b) => b.vendor_count - a.vendor_count);
    if (sortBy === 'alpha') return [...list].sort((a, b) => a.name.localeCompare(b.name));
    return list;
  }, [categories, searchQ, sortBy]);

  useEffect(() => {
    api
      .get<Category[]>('/categories')
      .then(setCategories)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-[#e4d7c3] pb-5">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-burgundy">
            <Compass className="h-3.5 w-3.5" /> EventSphere Disciplines
          </span>
          <h1 className="font-display mt-1 text-3xl font-bold text-charcoal sm:text-4xl">
            Curated Vendor Categories
          </h1>
          <p className="mt-1 text-sm text-charcoal-600">
            Select a specialized craft to explore verified studios, packages, and availability.
          </p>
        </div>
        <Link to="/vendors" className="btn-primary text-xs">
          Explore All Vendors
        </Link>
      </div>

      {!loading && categories.length > 0 && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-charcoal-500">
            Showing <strong className="text-charcoal">{visibleCategories.length}</strong> of{' '}
            <strong className="text-charcoal">{categories.length}</strong> specialties
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-60">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-charcoal-400" />
              <input
                type="search"
                value={searchQ}
                onChange={(e) => setSearchQ(e.target.value)}
                placeholder="Search category..."
                className="luxury-input pl-8 text-xs"
              />
            </div>
            <select
              aria-label="Sort categories"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'order' | 'studios' | 'alpha')}
              className="luxury-input w-44 text-xs"
            >
              <option value="order">Sort: Featured Order</option>
              <option value="studios">Most Studios</option>
              <option value="alpha">Alphabetical A–Z</option>
            </select>
          </div>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 9 }).map((_, idx) => (
            <div key={idx} className="h-56 animate-pulse rounded-xl bg-ivory-200" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {visibleCategories.map((cat) => (
            <Link
              key={cat.id}
              to={`/categories/${cat.slug}`}
              className="luxury-card group overflow-hidden rounded-xl transition-all hover:-translate-y-0.5 hover:shadow-luxury"
            >
              <div className="relative aspect-[16/9] overflow-hidden bg-burgundy-900">
                <img
                  src={resolveAssetUrl(cat.cover_image_url)}
                  alt={cat.name}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute right-3 top-3 rounded-full bg-ivory-50/95 px-2.5 py-0.5 text-xs font-semibold text-burgundy shadow">
                  {cat.vendor_count} Studio{cat.vendor_count === 1 ? '' : 's'}
                </div>
              </div>
              <div className="p-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-2xl font-semibold text-charcoal group-hover:text-burgundy">
                    {cat.name}
                  </h2>
                  <ArrowRight className="h-4 w-4 text-charcoal-400 group-hover:translate-x-0.5 group-hover:text-burgundy" />
                </div>
                <p className="mt-1 text-xs leading-relaxed text-charcoal-600">
                  {cat.description}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
