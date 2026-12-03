import React, { useEffect, useState } from 'react';
import { MessageSquare, Star } from 'lucide-react';
import { api } from '../../api/client';
import { Review } from '../../types';
import { EmptyState } from '../../components/EmptyState';
import { useMarketplace } from '../../context/MarketplaceContext';

export function VendorReviewsPage() {
  const { notify } = useMarketplace();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [replyDrafts, setReplyDrafts] = useState<Record<number, string>>({});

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
      <div className="mb-6 border-b border-[#e4d7c3] pb-5">
        <span className="text-xs font-semibold uppercase tracking-widest text-burgundy">
          Client Reputation
        </span>
        <h1 className="font-display mt-1 text-3xl font-bold text-charcoal">Client Reviews</h1>
      </div>

      {loading ? (
        <div className="h-44 animate-pulse rounded-xl bg-ivory-200" />
      ) : reviews.length === 0 ? (
        <EmptyState
          icon={<Star className="h-5 w-5" />}
          title="No client reviews yet"
          description="Completed bookings allow clients to rate your studio and leave testimonials."
        />
      ) : (
        <div className="space-y-4">
          {reviews.map((r) => (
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
                <div className="mt-3 flex gap-2">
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
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
