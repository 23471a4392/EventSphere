import React, { useEffect, useMemo, useState } from 'react';
import { Eye, EyeOff, Search, ShieldCheck } from 'lucide-react';
import { api } from '../../api/client';
import { StatusBadge } from '../../components/StatusBadge';
import { useMarketplace } from '../../context/MarketplaceContext';

export function AdminModerationPage() {
  const { notify } = useMarketplace();
  const [reports, setReports] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [reportFilter, setReportFilter] = useState<'all' | 'open' | 'resolved' | 'dismissed'>('all');
  const [reviewQuery, setReviewQuery] = useState('');
  const [reportedOnly, setReportedOnly] = useState(false);

  const visibleReports = useMemo(
    () => (reportFilter === 'all' ? reports : reports.filter((r) => r.status === reportFilter)),
    [reports, reportFilter]
  );

  const visibleReviews = useMemo(() => {
    const q = reviewQuery.trim().toLowerCase();
    return reviews.filter((rev) => {
      if (reportedOnly && !rev.is_reported) return false;
      if (!q) return true;
      return (
        (rev.customer_name || '').toLowerCase().includes(q) ||
        (rev.vendor_name || '').toLowerCase().includes(q) ||
        (rev.comment || '').toLowerCase().includes(q)
      );
    });
  }, [reviews, reviewQuery, reportedOnly]);
  const [auditLog, setAuditLog] = useState<any[]>([]);
  const [auditQuery, setAuditQuery] = useState('');
  const [auditType, setAuditType] = useState('all');
  const [auditPage, setAuditPage] = useState(1);
  const [auditTotal, setAuditTotal] = useState(0);
  const [auditTotalPages, setAuditTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const loadAuditLog = (q = auditQuery, target = auditType, pageNum = auditPage) => {
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (target !== 'all') params.set('target_type', target);
    params.set('page', String(pageNum));
    params.set('limit', '15');
    api
      .get<any>(`/admin/audit-log?${params.toString()}`)
      .then((res) => {
        setAuditLog(res.items || []);
        setAuditTotal(res.total || 0);
        setAuditTotalPages(res.total_pages || 1);
      })
      .catch(() => {});
  };

  const load = () => {
    setLoading(true);
    api
      .get<any>('/admin/reports')
      .then((res) => {
        setReports(res.reports || []);
        setReviews(res.reviews || []);
        if (!auditQuery.trim() && auditType === 'all' && auditPage === 1) {
          setAuditLog(res.audit_log || []);
        }
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    loadAuditLog();
  }, [auditQuery, auditType, auditPage]);

  const resolveReport = async (id: number, status: 'resolved' | 'dismissed', hideReview = false) => {
    await api.patch(`/admin/reports/${id}`, {
      status,
      admin_notes: `Marked ${status} by administrator`,
      hide_target_review: hideReview,
    });
    notify(`Report marked ${status}.`, 'success');
    load();
  };

  const toggleReviewVisibility = async (reviewId: number) => {
    await api.patch(`/admin/reviews/${reviewId}/toggle-visibility`);
    notify('Review visibility toggled.', 'success');
    load();
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6 border-b border-[#e4d7c3] pb-5">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-burgundy">
          <ShieldCheck className="h-3.5 w-3.5" /> Trust & Safety
        </span>
        <h1 className="font-display mt-1 text-3xl font-bold text-charcoal">
          Moderation, Reviews & Audit Log
        </h1>
      </div>

      {loading ? (
        <div className="h-56 animate-pulse rounded-2xl bg-ivory-200" />
      ) : (
        <div className="space-y-7">
          {/* Reports */}
          <section className="luxury-card rounded-2xl p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-2xl font-bold text-charcoal">
                Submitted Reports ({visibleReports.length})
              </h2>
              <div className="flex flex-wrap gap-1.5">
                {(['all', 'open', 'resolved', 'dismissed'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setReportFilter(st)}
                    className={`rounded-full border px-3 py-1 text-xs font-medium capitalize ${
                      reportFilter === st
                        ? 'border-burgundy bg-burgundy text-ivory-50'
                        : 'border-[#dfd2be] bg-ivory-50 text-charcoal-600'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
            {visibleReports.length === 0 ? (
              <p className="text-xs text-charcoal-500">No reports matching this status.</p>
            ) : (
              <div className="space-y-3">
                {visibleReports.map((r) => (
                  <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-ivory-200 bg-ivory p-3.5 text-xs">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-burgundy capitalize">{r.target_type} #{r.target_id}</span>
                        <StatusBadge status={r.status} />
                      </div>
                      <p className="mt-1 font-semibold text-charcoal">{r.reason}</p>
                      {r.details && <p className="text-charcoal-600">{r.details}</p>}
                      <p className="text-[11px] text-charcoal-400">Reported by {r.reporter_name}</p>
                    </div>
                    {r.status === 'open' && (
                      <div className="flex flex-wrap gap-2">
                        <button type="button" onClick={() => resolveReport(r.id, 'resolved', r.target_type === 'review')} className="btn-forest px-3 py-1 text-[11px]">
                          Resolve
                        </button>
                        <button type="button" onClick={() => resolveReport(r.id, 'dismissed')} className="btn-secondary px-3 py-1 text-[11px]">
                          Dismiss
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Reviews Moderation */}
          <section className="luxury-card rounded-2xl p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-2xl font-bold text-charcoal">
                Platform Reviews ({visibleReviews.length})
              </h2>
              <div className="flex flex-wrap items-center gap-3">
                <label className="flex cursor-pointer items-center gap-1.5 text-xs font-medium text-charcoal">
                  <input
                    type="checkbox"
                    checked={reportedOnly}
                    onChange={(e) => setReportedOnly(e.target.checked)}
                    className="accent-burgundy"
                  />
                  Reported Only
                </label>
                <div className="relative w-56">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-charcoal-400" />
                  <input
                    type="search"
                    value={reviewQuery}
                    onChange={(e) => setReviewQuery(e.target.value)}
                    placeholder="Search reviewer, studio..."
                    className="luxury-input pl-8 text-xs"
                  />
                </div>
              </div>
            </div>
            <div className="space-y-2.5">
              {visibleReviews.map((rev) => (
                <div key={rev.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-ivory-200 bg-ivory p-3 text-xs">
                  <div>
                    <p className="font-semibold text-charcoal">
                      {rev.customer_name} → <span className="text-burgundy">{rev.vendor_name}</span> ({rev.rating}★)
                      {rev.is_reported && <span className="ml-2 rounded bg-burgundy-100 px-1.5 py-0.5 text-[10px] text-burgundy">Reported</span>}
                      {rev.is_hidden && <span className="ml-2 rounded bg-charcoal text-ivory-50 px-1.5 py-0.5 text-[10px]">Hidden</span>}
                    </p>
                    <p className="text-charcoal-600">{rev.comment}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleReviewVisibility(rev.id)}
                    className="btn-secondary px-2.5 py-1 text-[11px]"
                  >
                    {rev.is_hidden ? <><Eye className="h-3 w-3" /> Unhide</> : <><EyeOff className="h-3 w-3" /> Hide</>}
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* Audit Log */}
          <section className="luxury-card rounded-2xl p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl font-bold text-charcoal">
                  Admin Action Audit Log ({auditTotal})
                </h2>
                <p className="text-xs text-charcoal-500">
                  Search or filter governance actions across users, vendors, reviews, and settings.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-charcoal-400" />
                  <input
                    type="search"
                    value={auditQuery}
                    onChange={(e) => {
                      setAuditQuery(e.target.value);
                      setAuditPage(1);
                    }}
                    placeholder="Filter action or details..."
                    className="luxury-input w-52 pl-8 text-xs"
                  />
                </div>
                <select
                  aria-label="Filter audit target"
                  value={auditType}
                  onChange={(e) => {
                    setAuditType(e.target.value);
                    setAuditPage(1);
                  }}
                  className="luxury-input w-40 text-xs"
                >
                  <option value="all">All Targets</option>
                  <option value="vendor">Vendor</option>
                  <option value="user">User</option>
                  <option value="category">Category</option>
                  <option value="review">Review</option>
                  <option value="report">Report</option>
                  <option value="settings">Settings</option>
                </select>
              </div>
            </div>
            {auditLog.length === 0 ? (
              <p className="text-xs text-charcoal-500">No administrative actions matched the active filter.</p>
            ) : (
              <>
                <div className="divide-y divide-ivory-200 text-xs">
                  {auditLog.map((a) => (
                    <div key={a.id} className="flex flex-wrap justify-between gap-2 py-2">
                      <span>
                        <strong>{a.admin_name}</strong> performed <code className="rounded bg-ivory-200 px-1">{a.action}</code> on {a.target_type} #{a.target_id}
                        {a.details ? ` — ${a.details}` : ''}
                      </span>
                      <span className="text-charcoal-400">{new Date(a.created_at).toLocaleString()}</span>
                    </div>
                  ))}
                </div>
                {auditTotalPages > 1 && (
                  <div className="mt-4 flex items-center justify-between border-t border-ivory-200 pt-3 text-xs">
                    <span className="text-charcoal-500">
                      Page {auditPage} of {auditTotalPages}
                    </span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={auditPage <= 1}
                        onClick={() => setAuditPage((p) => Math.max(1, p - 1))}
                        className="btn-secondary px-3 py-1 text-xs disabled:opacity-50"
                      >
                        Previous
                      </button>
                      <button
                        type="button"
                        disabled={auditPage >= auditTotalPages}
                        onClick={() => setAuditPage((p) => Math.min(auditTotalPages, p + 1))}
                        className="btn-secondary px-3 py-1 text-xs disabled:opacity-50"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
