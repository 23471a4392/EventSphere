import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, BadgeCheck, Download, Plus, Printer, Scale, Star, Trash2, X } from 'lucide-react';
import { api, formatCurrency, resolveAssetUrl } from '../api/client';
import { VendorCard, VendorDetail } from '../types';
import { useMarketplace } from '../context/MarketplaceContext';
import { EmptyState } from '../components/EmptyState';

export function ComparePage() {
  const { compareIds, toggleCompare, clearCompare } = useMarketplace();
  const [vendors, setVendors] = useState<VendorDetail[]>([]);
  const [allVendors, setAllVendors] = useState<VendorCard[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api
      .get<{ items: VendorCard[] }>('/vendors?limit=30')
      .then((res) => setAllVendors(res.items))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (compareIds.length === 0) {
      setVendors([]);
      return;
    }
    setLoading(true);
    api
      .get<VendorDetail[]>(`/vendors/compare?ids=${compareIds.join(',')}`)
      .then(setVendors)
      .finally(() => setLoading(false));
  }, [compareIds]);

  const unadded = allVendors.filter((v) => !compareIds.includes(v.id));
  const lowestPrice =
    vendors.length >= 2 ? Math.min(...vendors.map((v) => Number(v.starting_price || 0))) : null;
  const highestRating =
    vendors.length >= 2 ? Math.max(...vendors.map((v) => Number(v.average_rating || 0))) : null;

  const exportComparisonCsv = () => {
    const headers = [
      'Studio Name',
      'City',
      'Starting Price (INR)',
      'Average Rating',
      'Review Count',
      'Verified',
      'Years Experience',
      'Max Capacity',
      'Response SLA (hrs)',
      'Packages Count',
    ];
    const escape = (val: string | number | boolean) =>
      `"${String(val).replace(/"/g, '""')}"`;
    const rows = vendors.map((v) => [
      v.business_name,
      `${v.city}${v.state ? `, ${v.state}` : ''}`,
      v.starting_price,
      v.average_rating,
      v.review_count,
      v.is_verified ? 'Yes' : 'No',
      v.years_experience,
      v.max_capacity || 'Flexible',
      v.response_time_hours,
      v.packages.length,
    ]);
    const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'eventsphere_vendor_comparison.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-[#e4d7c3] pb-5">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-burgundy">
            <Scale className="h-3.5 w-3.5" /> Side-by-Side Analysis
          </span>
          <h1 className="font-display mt-1 text-3xl font-bold text-charcoal sm:text-4xl">
            Compare Event Studios
          </h1>
          <p className="mt-1 text-sm text-charcoal-600">
            Evaluate up to 4 vendors across starting investment, packages, experience, capacity, and client ratings.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {unadded.length > 0 && compareIds.length < 4 && (
            <select
              aria-label="Add vendor to compare"
              value=""
              onChange={(e) => {
                if (e.target.value) toggleCompare(Number(e.target.value));
              }}
              className="luxury-input w-56 text-xs"
            >
              <option value="">+ Add studio to compare...</option>
              {unadded.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.business_name} ({v.city})
                </option>
              ))}
            </select>
          )}
          {vendors.length > 0 && (
            <>
              <button type="button" onClick={exportComparisonCsv} className="btn-secondary text-xs">
                <Download className="h-3.5 w-3.5" /> Export CSV
              </button>
              <button type="button" onClick={() => window.print()} className="btn-secondary text-xs">
                <Printer className="h-3.5 w-3.5" /> Print
              </button>
            </>
          )}
          {compareIds.length > 0 && (
            <button type="button" onClick={clearCompare} className="btn-secondary text-xs">
              <Trash2 className="h-3.5 w-3.5" /> Clear All
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="h-80 animate-pulse rounded-2xl bg-ivory-200" />
      ) : vendors.length === 0 ? (
        <EmptyState
          icon={<Scale className="h-5 w-5" />}
          title="No studios selected for comparison"
          description="Select up to 4 vendors from the directory or use the quick dropdown above to compare them side by side."
          action={
            <Link to="/vendors" className="btn-primary text-xs">
              <Plus className="h-3.5 w-3.5" /> Browse Vendors
            </Link>
          }
        />
      ) : (
        <div className="luxury-card overflow-x-auto rounded-2xl">
          <table className="w-full min-w-[680px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-ivory-200 bg-ivory-50">
                <th className="w-44 p-4 font-semibold uppercase tracking-wider text-charcoal-500">
                  Criteria
                </th>
                {vendors.map((v) => (
                  <th key={v.id} className="min-w-[220px] p-4 align-top">
                    <div className="relative mb-2 aspect-[16/9] overflow-hidden rounded-lg bg-burgundy-900">
                      <img
                        src={resolveAssetUrl(v.cover_image_url)}
                        alt={v.business_name}
                        className="h-full w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => toggleCompare(v.id)}
                        title="Remove"
                        className="absolute right-1.5 top-1.5 rounded-full bg-charcoal/80 p-1 text-ivory-50 hover:bg-burgundy"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                    <Link
                      to={`/vendors/${v.id}`}
                      className="font-display text-lg font-bold text-charcoal hover:text-burgundy"
                    >
                      {v.business_name}
                    </Link>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-ivory-200">
              <tr>
                <td className="p-4 font-semibold text-charcoal-600">Starting Price</td>
                {vendors.map((v) => (
                  <td key={v.id} className="p-4 text-sm font-bold text-burgundy">
                    <span>{formatCurrency(v.starting_price)}</span>
                    {lowestPrice !== null && v.starting_price === lowestPrice && (
                      <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-forest-100 px-2 py-0.5 text-[10px] font-semibold text-forest-700">
                        Best Value
                      </span>
                    )}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-charcoal-600">Rating & Reviews</td>
                {vendors.map((v) => (
                  <td key={v.id} className="p-4">
                    <span className="inline-flex items-center gap-1 font-semibold text-charcoal">
                      <Star className="h-3.5 w-3.5 fill-gold text-gold" />
                      {v.average_rating > 0 ? v.average_rating.toFixed(1) : 'New'} ({v.review_count} reviews)
                    </span>
                    {highestRating !== null && highestRating > 0 && v.average_rating === highestRating && (
                      <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-gold-100 px-2 py-0.5 text-[10px] font-semibold text-burgundy">
                        <Award className="h-3 w-3" /> Top Rated
                      </span>
                    )}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-charcoal-600">Location</td>
                {vendors.map((v) => (
                  <td key={v.id} className="p-4">{v.city}{v.state ? `, ${v.state}` : ''}</td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-charcoal-600">Verification</td>
                {vendors.map((v) => (
                  <td key={v.id} className="p-4">
                    {v.is_verified ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-forest">
                        <BadgeCheck className="h-4 w-4" /> Verified Studio
                      </span>
                    ) : (
                      <span className="text-charcoal-400">Standard Listing</span>
                    )}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-charcoal-600">Experience</td>
                {vendors.map((v) => (
                  <td key={v.id} className="p-4">{v.years_experience} years</td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-charcoal-600">Max Capacity</td>
                {vendors.map((v) => (
                  <td key={v.id} className="p-4">{v.max_capacity ? `${v.max_capacity} guests` : 'Flexible'}</td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-charcoal-600">Response SLA</td>
                {vendors.map((v) => (
                  <td key={v.id} className="p-4">~{v.response_time_hours} hours</td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-charcoal-600">Categories</td>
                {vendors.map((v) => (
                  <td key={v.id} className="p-4">
                    <div className="flex flex-wrap gap-1">
                      {v.categories.map((c) => (
                        <span key={c.id} className="rounded bg-ivory-200 px-2 py-0.5 text-[11px]">
                          {c.name}
                        </span>
                      ))}
                    </div>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-charcoal-600">Packages</td>
                {vendors.map((v) => (
                  <td key={v.id} className="p-4 align-top">
                    <ul className="space-y-1">
                      {v.packages.map((p) => (
                        <li key={p.id}>
                          <span className="font-medium text-charcoal">{p.name}</span> —{' '}
                          <span className="text-burgundy font-semibold">{formatCurrency(p.price)}</span>
                        </li>
                      ))}
                    </ul>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-charcoal-600">Actions</td>
                {vendors.map((v) => (
                  <td key={v.id} className="p-4">
                    <div className="flex gap-2">
                      <Link to={`/book/${v.id}`} className="btn-primary px-3 py-1.5 text-xs">
                        Book Now
                      </Link>
                      <Link to={`/vendors/${v.id}`} className="btn-secondary px-3 py-1.5 text-xs">
                        Profile
                      </Link>
                    </div>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
