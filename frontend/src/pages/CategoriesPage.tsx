import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Compass } from 'lucide-react';
import { api, resolveAssetUrl } from '../api/client';
import { Category } from '../types';

export function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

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

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 9 }).map((_, idx) => (
            <div key={idx} className="h-56 animate-pulse rounded-xl bg-ivory-200" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => (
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
