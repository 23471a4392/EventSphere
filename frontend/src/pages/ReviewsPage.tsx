import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Star } from 'lucide-react';
import { api } from '../api/client';
import { Booking, Review } from '../types';
import { EmptyState } from '../components/EmptyState';
import { useMarketplace } from '../context/MarketplaceContext';

export function ReviewsPage() {
  const { notify } = useMarketplace();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [eligibleBookings, setEligibleBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeBookingId, setActiveBookingId] = useState<number | null>(null);
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [searchQ, setSearchQ] = useState('');
  const [starFilter, setStarFilter] = useState<number | 'all'>('all');

  const visibleReviews = useMemo(() => {
    const q = searchQ.trim().toLowerCase();
    return reviews.filter((r) => {
      if (starFilter !== 'all' && r.rating !== starFilter) return false;
      if (!q) return true;
      return (
        (r.title || '').toLowerCase().includes(q) ||
        r.comment.toLowerCase().includes(q)
      );
    });
  }, [reviews, searchQ, starFilter]);

  const loadData = () => {
    setLoading(true);
    Promise.all([
      api.get<Review[]>('/reviews/my'),
      api.get<Booking[]>('/bookings/my'),
    ])
      .then(([revs, bks]) => {
        setReviews(revs);
        setEligibleBookings(
          bks.filter(
            (b) => ['Confirmed', 'In Progress', 'Completed'].includes(b.status) && !b.has_review
          )
        );
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBookingId) return;
    try {
      await api.post('/reviews', { booking_id: activeBookingId, rating, title, comment });
      notify('Review published!', 'success');
      setActiveBookingId(null);
      setTitle('');
      setComment('');
      loadData();
    } catch (err: any) {
      notify(err.message || 'Could not submit review.', 'error');
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="mb-6 border-b border-[#e4d7c3] pb-5">
        <span className="text-xs font-semibold uppercase tracking-widest text-burgundy">
          Verified Feedback
        </span>
        <h1 className="font-display mt-1 text-3xl font-bold text-charcoal">Reviews & Ratings</h1>
      </div>

      {eligibleBookings.length > 0 && (
        <section className="luxury-card mb-6 rounded-xl p-5">
          <h2 className="font-display mb-3 text-xl font-bold text-charcoal">
            Bookings Ready for Your Review
          </h2>
          <div className="space-y-2.5">
            {eligibleBookings.map((b) => (
              <div key={b.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-ivory p-3 text-xs">
                <div>
                  <span className="font-semibold text-charcoal">{b.vendor_name}</span>{' '}
                  <span className="text-charcoal-500">({b.event_type} • {b.event_date})</span>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveBookingId(b.id)}
                  className="btn-primary px-3 py-1 text-xs"
                >
                  Write Review
                </button>
              </div>
            ))}
          </div>

          {activeBookingId && (
            <form onSubmit={handleSubmit} className="mt-4 space-y-3 border-t border-ivory-200 pt-4">
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setRating(n)}
                    className={`rounded-lg border px-3 py-1 text-xs font-bold ${
                      rating >= n ? 'border-gold bg-gold-100 text-burgundy' : 'border-ivory-300 text-charcoal-400'
                    }`}
                  >
                    {n}★
                  </button>
                ))}
              </div>
              <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Review title" className="luxury-input" />
              <textarea required minLength={5} rows={3} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Write your review..." className="luxury-input" />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setActiveBookingId(null)} className="btn-secondary text-xs">Cancel</button>
                <button type="submit" className="btn-primary text-xs">Publish Review</button>
              </div>
            </form>
          )}
        </section>
      )}

      {loading ? (
        <div className="h-40 animate-pulse rounded-xl bg-ivory-200" />
      ) : reviews.length === 0 ? (
        <EmptyState
          icon={<Star className="h-5 w-5" />}
          title="No reviews submitted yet"
          description="Once you confirm or complete a booking, you can share your rating and feedback here."
          action={<Link to="/bookings" className="btn-secondary text-xs">View My Bookings</Link>}
        />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {(['all', 5, 4, 3, 2, 1] as const).map((s) => (
                <button
                  key={String(s)}
                  type="button"
                  onClick={() => setStarFilter(s)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium ${
                    starFilter === s
                      ? 'border-burgundy bg-burgundy text-ivory-50'
                      : 'border-[#dfd2be] bg-ivory-50 text-charcoal-600'
                  }`}
                >
                  {s === 'all' ? `All (${reviews.length})` : `${s}★`}
                </button>
              ))}
            </div>
            <div className="relative w-60">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-charcoal-400" />
              <input
                type="search"
                value={searchQ}
                onChange={(e) => setSearchQ(e.target.value)}
                placeholder="Search my reviews..."
                className="luxury-input pl-8 text-xs"
              />
            </div>
          </div>

          {visibleReviews.length === 0 ? (
            <EmptyState
              icon={<Star className="h-5 w-5" />}
              title="No matching reviews"
              description="Try selecting a different star rating or clearing your search."
            />
          ) : (
            visibleReviews.map((r) => (
              <div key={r.id} className="luxury-card rounded-xl p-5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-gold-600">{'★'.repeat(r.rating)}</span>
                  <Link to={`/vendors/${r.vendor_id}`} className="text-xs font-medium text-burgundy hover:underline">
                    View Studio →
                  </Link>
                </div>
                {r.title && <h3 className="font-display mt-1 text-xl font-bold text-charcoal">{r.title}</h3>}
                <p className="mt-1 text-xs leading-relaxed text-charcoal-700">{r.comment}</p>
                {r.vendor_reply && (
                  <div className="mt-3 rounded-lg border-l-2 border-gold bg-ivory p-3 text-xs">
                    <strong className="text-burgundy">Vendor Reply: </strong>{r.vendor_reply}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
