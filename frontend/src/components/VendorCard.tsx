import React from 'react';
import { Link } from 'react-router-dom';
import {
  BadgeCheck,
  Clock,
  Heart,
  MapPin,
  Scale,
  Sparkles,
  Star,
} from 'lucide-react';
import { VendorCard as VendorCardType } from '../types';
import { formatCurrency, resolveAssetUrl } from '../api/client';
import { useMarketplace } from '../context/MarketplaceContext';

interface Props {
  vendor: VendorCardType;
}

export function VendorCard({ vendor }: Props) {
  const { compareIds, toggleCompare, favoriteIds, toggleFavorite } = useMarketplace();
  const isFav = favoriteIds.includes(vendor.id);
  const isCompared = compareIds.includes(vendor.id);

  return (
    <article className="luxury-card group flex flex-col overflow-hidden rounded-xl transition-all duration-200 hover:-translate-y-0.5 hover:shadow-luxury">
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-burgundy-900">
        <Link to={`/vendors/${vendor.id}`} className="block h-full w-full">
          <img
            src={resolveAssetUrl(vendor.cover_image_url)}
            alt={vendor.business_name}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            loading="lazy"
          />
        </Link>

        {/* Top badges */}
        <div className="pointer-events-none absolute left-2.5 top-2.5 flex flex-wrap gap-1.5">
          {vendor.is_verified && (
            <span className="inline-flex items-center gap-1 rounded-full bg-ivory-50/95 px-2.5 py-0.5 text-[11px] font-semibold text-forest shadow-sm backdrop-blur-sm">
              <BadgeCheck className="h-3.5 w-3.5 text-forest" />
              Verified
            </span>
          )}
          {vendor.is_featured && (
            <span className="inline-flex items-center gap-1 rounded-full bg-burgundy/90 px-2.5 py-0.5 text-[11px] font-medium text-gold-100 shadow-sm">
              <Sparkles className="h-3 w-3 text-gold-300" />
              Curated
            </span>
          )}
          {vendor.is_sample_data && (
            <span className="rounded-full bg-charcoal/80 px-2 py-0.5 text-[10px] font-medium text-ivory-100">
              Sample Showcase
            </span>
          )}
        </div>

        {/* Action buttons */}
        <div className="absolute right-2.5 top-2.5 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => toggleCompare(vendor.id)}
            title={isCompared ? 'Remove from comparison' : 'Add to compare'}
            aria-label={isCompared ? 'Remove from comparison' : 'Add to compare'}
            className={`inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-xs font-medium shadow-sm transition-colors ${
              isCompared
                ? 'bg-gold text-charcoal'
                : 'bg-ivory-50/95 text-charcoal hover:bg-gold-100'
            }`}
          >
            <Scale className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{isCompared ? 'Comparing' : 'Compare'}</span>
          </button>
          <button
            type="button"
            onClick={() => toggleFavorite(vendor.id)}
            title={isFav ? 'Remove from favorites' : 'Save to favorites'}
            aria-label={isFav ? 'Remove from favorites' : 'Save to favorites'}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-full shadow-sm transition-colors ${
              isFav
                ? 'bg-burgundy text-ivory-50'
                : 'bg-ivory-50/95 text-charcoal hover:bg-rose-light hover:text-burgundy'
            }`}
          >
            <Heart className={`h-4 w-4 ${isFav ? 'fill-current' : ''}`} />
          </button>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="mb-1.5 flex items-start justify-between gap-2">
          <div className="min-w-0">
            <Link
              to={`/vendors/${vendor.id}`}
              className="font-display block truncate text-xl font-semibold text-charcoal hover:text-burgundy transition-colors"
            >
              {vendor.business_name}
            </Link>
            <div className="mt-0.5 flex items-center gap-2 text-xs text-charcoal-500">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-burgundy" />
                {vendor.city}
                {vendor.state ? `, ${vendor.state}` : ''}
              </span>
              <span>•</span>
              <span>{vendor.years_experience} yrs exp</span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1 rounded-md bg-gold-50 px-2 py-1 text-xs font-semibold text-charcoal border border-gold-200">
            <Star className="h-3.5 w-3.5 fill-gold text-gold" />
            <span>{vendor.average_rating > 0 ? vendor.average_rating.toFixed(1) : 'New'}</span>
            {vendor.review_count > 0 && (
              <span className="text-charcoal-400 font-normal">({vendor.review_count})</span>
            )}
          </div>
        </div>

        {vendor.tagline && (
          <p className="mb-3 line-clamp-2 text-xs leading-relaxed text-charcoal-600">
            {vendor.tagline}
          </p>
        )}

        <div className="mb-3 flex flex-wrap gap-1.5">
          {vendor.categories.slice(0, 3).map((cat) => (
            <Link
              key={cat.id}
              to={`/categories/${cat.slug}`}
              className="rounded-md bg-ivory-200/75 px-2 py-0.5 text-[11px] font-medium text-charcoal-600 hover:bg-burgundy-50 hover:text-burgundy transition-colors"
            >
              {cat.name}
            </Link>
          ))}
        </div>

        <div className="mt-auto flex items-center justify-between border-t border-ivory-200 pt-3">
          <div>
            <span className="block text-[10px] uppercase tracking-wider text-charcoal-400">
              Starting from
            </span>
            <span className="text-sm font-bold text-burgundy">
              {formatCurrency(vendor.starting_price)}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden xl:inline-flex items-center gap-1 text-[11px] text-charcoal-400">
              <Clock className="h-3 w-3" />~{vendor.response_time_hours}h reply
            </span>
            <Link to={`/vendors/${vendor.id}`} className="btn-primary px-3 py-1.5 text-xs">
              View Studio
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
