import React, { useEffect, useMemo, useState } from 'react';
import { MessageSquare, Search, Star } from 'lucide-react';
import { api } from '../../api/client';
import { Review } from '../../types';
import { EmptyState } from '../../components/EmptyState';
import { useMarketplace } from '../../context/MarketplaceContext';

export function VendorReviewsPage() {
  const { notify } = useMarketplace();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [replyDrafts, setReplyDrafts] = useState<Record<number, string>>({});
  const [starFilter, setStarFilter] = useState<number | 'all'>('all');
  const [unansweredOnly, setUnansweredOnly] = useState(false);
  const [searchQ, setSearchQ] = useState('');

  const filteredReviews = useMemo(() => {
    const q = searchQ.trim().toLowerCase();
    return reviews.filter((r) => {
      if (starFilter !== 'all' && r.rating !== starFilter) return false;
      if (unansweredOnly && Boolean(r.vendor_reply)) return false;
      if (!q) return true;
      return (
        r.customer_name.toLowerCase().includes(q) ||
        (r.title || '').toLowerCase().includes(q) ||
        r.comment.toLowerCase().includes(q)
      );
    });
  }, [reviews, starFilter, unansweredOnly, searchQ]);

  const avgRating = useMemo(() => {
    if (reviews.length === 0) return 0;
    return reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length;
  }, [reviews]);

  const load = () => {
    setLoading(true);
    api
      .get<Review[]>('/reviews/vendor')
      .then(setReviews)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const submitReply = async (reviewId: number) => {
    const reply = (replyDrafts[reviewId] || '').trim();
    if (reply.length < 2) {
      notify('Please enter a response.', 'error');
      return;
    }
    try {
      await api.post(`/reviews/${reviewId}/reply`, { reply });
      notify('Reply published!', 'success');
      load();
    } catch (err: any) {
      notify(err.message || 'Reply failed.', 'error');
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-[#e4d7c3] pb-5">
        <div>
          <span className="text-xs font-semibold uppercase tracking-widest text-burgundy">
            Client Reputation
          </span>
          <h1 className="font-display mt-1 text-3xl font-bold text-charcoal">Client Reviews</h1>
        </div>
        {reviews.length > 0 && (
          <div className="flex items-center gap-4 rounded-xl border border-gold-300 bg-gold-50 px-4 py-2 text-xs">
            <div>
              <span className="text-[10px] uppercase text-charcoal-400">Studio Average</span>
              <p className="font-display text-xl font-bold text-burgundy">{avgRating.toFixed(1)}★</p>
            </div>
            <div className="border-l border-gold-300 pl-4">
              <span className="text-[10px] uppercase text-charcoal-400">Awaiting Reply</span>
              <p className="font-display text-xl font-bold text-charcoal">
                {reviews.filter((r) => !r.vendor_reply).length}
              </p>
            </div>
          </div>
        )}
      </div>

      {reviews.length > 0 && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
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
            <label className="ml-2 flex cursor-pointer items-center gap-1.5 text-xs font-medium text-charcoal">
              <input
                type="checkbox"
                checked={unansweredOnly}
                onChange={(e) => setUnansweredOnly(e.target.checked)}
                className="accent-burgundy"
              />
              Unanswered Only
            </label>
          </div>
          <div className="relative w-64">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-charcoal-400" />
            <input
              type="search"
              value={searchQ}
              onChange={(e) => setSearchQ(e.target.value)}
              placeholder="Search reviewer or feedback..."
              className="luxury-input pl-8 text-xs"
            />
          </div>
        </div>
      )}

      {loading ? (
        <div className="h-44 animate-pulse rounded-xl bg-ivory-200" />
      ) : filteredReviews.length === 0 ? (
        <EmptyState
          icon={<Star className="h-5 w-5" />}
          title={reviews.length === 0 ? 'No client reviews yet' : 'No reviews match this filter'}
          description={
            reviews.length === 0
              ? 'Completed bookings allow clients to rate your studio and leave testimonials.'
              : 'Try clearing your rating or keyword filter.'
          }
        />
      ) : (
        <div className="space-y-4">
          {filteredReviews.map((r) => (
            <div key={r.id} className="luxury-card rounded-xl p-5">
              <div className="flex items-center justify-between">
                <div>
                  <span className="font-semibold text-charcoal">{r.customer_name}</span>
                  <span className="ml-2 text-sm text-gold-600">{'★'.repeat(r.rating)}</span>
                </div>
                <span className="text-[11px] text-charcoal-400">
                  {new Date(r.created_at).toLocaleDateString()}
                </span>
              </div>
              {r.title && <h2 className="font-display mt-1 text-xl font-bold text-charcoal">{r.title}</h2>}
              <p className="mt-1 text-xs leading-relaxed text-charcoal-700">{r.comment}</p>

              {r.vendor_reply ? (
                <div className="mt-3 rounded-lg border-l-2 border-gold bg-ivory p-3 text-xs">
                  <strong className="text-burgundy">Your Reply: </strong>
                  {r.vendor_reply}
                </div>
              ) : (
                <div className="mt-3 space-y-2">
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      'Thank you so much for celebrating with us! It was an honor serving your event.',
                      'Grateful for your kind words and trust in our creative studio!',
                    ].map((snippet, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setReplyDrafts({ ...replyDrafts, [r.id]: snippet })}
                        className="rounded-full border border-[#dfd2be] bg-ivory px-2.5 py-0.5 text-[11px] text-charcoal-600 hover:border-burgundy hover:text-burgundy"
                      >
                        {idx === 0 ? '+ Thank You Note' : '+ Grateful Studio Note'}
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={replyDrafts[r.id] || ''}
                      onChange={(e) => setReplyDrafts({ ...replyDrafts, [r.id]: e.target.value })}
                      placeholder="Write a gracious response..."
                      className="luxury-input flex-1 text-xs"
                    />
                    <button type="button" onClick={() => submitReply(r.id)} className="btn-primary text-xs">
                      <MessageSquare className="h-3.5 w-3.5" /> Reply
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
