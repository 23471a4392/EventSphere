import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BadgeCheck, Check, Download, Search, Sparkles, X, XCircle } from 'lucide-react';
import { api, formatCurrency } from '../../api/client';
import { VendorCard } from '../../types';
import { StatusBadge } from '../../components/StatusBadge';
import { useMarketplace } from '../../context/MarketplaceContext';

export function AdminVendorsPage() {
  const { notify } = useMarketplace();
  const [vendors, setVendors] = useState<VendorCard[]>([]);
  const [statusCounts, setStatusCounts] = useState<Record<string, number>>({});
  const [statusFilter, setStatusFilter] = useState('all');
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const [reasonModal, setReasonModal] = useState<{
    vendor: VendorCard;
    targetStatus: 'rejected' | 'suspended';
  } | null>(null);
  const [reasonText, setReasonText] = useState('');

  const load = () => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), limit: '15' });
    if (statusFilter !== 'all') params.set('status', statusFilter);
    if (verifiedOnly) params.set('verified_only', 'true');
    if (q.trim()) params.set('q', q.trim());
    api
      .get<{ items: VendorCard[]; total_pages: number; status_counts?: Record<string, number> }>(
        `/admin/vendors?${params.toString()}`
      )
      .then((res) => {
        setVendors(res.items);
        setTotalPages(res.total_pages);
        if (res.status_counts) setStatusCounts(res.status_counts);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [statusFilter, verifiedOnly, q, page]);

  const updateApproval = async (
    vendorId: number,
    approval_status: string,
    extra: { reason?: string; is_verified?: boolean; is_featured?: boolean } = {}
  ) => {
    try {
      await api.patch(`/admin/vendors/${vendorId}/approval`, {
        approval_status,
        ...extra,
      });
      notify('Vendor record updated.', 'success');
      setReasonModal(null);
      setReasonText('');
      load();
    } catch (err: any) {
      notify(err.message || 'Update failed.', 'error');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-[#e4d7c3] pb-5">
        <div>
          <span className="text-xs font-semibold uppercase tracking-widest text-burgundy">
            Studio Verification
          </span>
          <h1 className="font-display mt-1 text-3xl font-bold text-charcoal">Manage Vendors</h1>
        </div>
        <button
          type="button"
          onClick={() => api.downloadCsv('/admin/export/vendors-csv', 'eventsphere_vendors.csv')}
          className="btn-secondary text-xs"
        >
          <Download className="h-3.5 w-3.5" /> Export Vendors CSV
        </button>
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {['all', 'pending', 'approved', 'rejected', 'suspended'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => { setStatusFilter(st); setPage(1); }}
              className={`rounded-full border px-3 py-1 text-xs font-medium capitalize ${
                statusFilter === st ? 'border-burgundy bg-burgundy text-ivory-50' : 'border-[#dfd2be] bg-ivory-50'
              }`}
            >
              {st}{statusCounts[st] !== undefined ? ` (${statusCounts[st]})` : ''}
            </button>
          ))}
          <label className="ml-2 flex cursor-pointer items-center gap-1.5 text-xs font-medium text-charcoal">
            <input
              type="checkbox"
              checked={verifiedOnly}
              onChange={(e) => { setVerifiedOnly(e.target.checked); setPage(1); }}
              className="accent-burgundy"
            />
            Verified Only
          </label>
        </div>
        <div className="relative w-64">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-charcoal-400" />
          <input
            type="text"
            value={q}
            onChange={(e) => { setQ(e.target.value); setPage(1); }}
            placeholder="Search studio or city..."
            className="luxury-input pl-8 text-xs"
          />
        </div>
      </div>

      <div className="luxury-card overflow-x-auto rounded-2xl">
        <table className="w-full min-w-[760px] text-left text-xs">
          <thead className="border-b border-ivory-200 bg-ivory-50 text-charcoal-500">
            <tr>
              <th className="px-4 py-3 font-semibold">Studio</th>
              <th className="px-4 py-3 font-semibold">City</th>
              <th className="px-4 py-3 font-semibold">Starting</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold">Badges</th>
              <th className="px-4 py-3 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ivory-200">
            {loading ? (
              <tr><td colSpan={6} className="p-6 text-center text-charcoal-400">Loading studios...</td></tr>
            ) : vendors.length === 0 ? (
              <tr><td colSpan={6} className="p-6 text-center text-charcoal-400">No vendors match this filter.</td></tr>
            ) : (
              vendors.map((v) => (
                <tr key={v.id}>
                  <td className="px-4 py-3">
                    <Link to={`/vendors/${v.id}`} className="font-bold text-charcoal hover:text-burgundy">
                      {v.business_name}
                    </Link>
                    <p className="text-[11px] text-charcoal-500">
                      {v.categories.map((c) => c.name).join(', ')}
                    </p>
                  </td>
                  <td className="px-4 py-3">{v.city}</td>
                  <td className="px-4 py-3 font-semibold text-burgundy">{formatCurrency(v.starting_price)}</td>
                  <td className="px-4 py-3"><StatusBadge status={v.approval_status} /></td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => updateApproval(v.id, v.approval_status, { is_verified: !v.is_verified })}
                        className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium ${
                          v.is_verified ? 'bg-forest-100 text-forest-700' : 'bg-ivory-200 text-charcoal-500'
                        }`}
                      >
                        <BadgeCheck className="h-3 w-3" /> {v.is_verified ? 'Verified' : 'Unverified'}
                      </button>
                      <button
                        type="button"
                        onClick={() => updateApproval(v.id, v.approval_status, { is_featured: !v.is_featured })}
                        className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium ${
                          v.is_featured ? 'bg-gold-200 text-charcoal' : 'bg-ivory-200 text-charcoal-500'
                        }`}
                      >
                        <Sparkles className="h-3 w-3" /> {v.is_featured ? 'Featured' : 'Standard'}
                      </button>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex flex-wrap justify-end gap-1.5">
                      {v.approval_status !== 'approved' && (
                        <button
                          type="button"
                          onClick={() => updateApproval(v.id, 'approved', { is_verified: true })}
                          className="btn-forest px-2.5 py-1 text-[11px]"
                        >
                          <Check className="h-3 w-3" /> Approve
                        </button>
                      )}
                      {v.approval_status === 'pending' && (
                        <button
                          type="button"
                          onClick={() => setReasonModal({ vendor: v, targetStatus: 'rejected' })}
                          className="btn-secondary px-2.5 py-1 text-[11px] text-burgundy"
                        >
                          <XCircle className="h-3 w-3" /> Reject
                        </button>
                      )}
                      {v.approval_status === 'approved' && (
                        <button
                          type="button"
                          onClick={() => setReasonModal({ vendor: v, targetStatus: 'suspended' })}
                          className="btn-secondary px-2.5 py-1 text-[11px] text-burgundy"
                        >
                          Suspend
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="mt-4 flex justify-center gap-2 text-xs">
          <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="btn-secondary px-3 py-1">Prev</button>
          <span className="py-1">Page {page} of {totalPages}</span>
          <button type="button" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} className="btn-secondary px-3 py-1">Next</button>
        </div>
      )}

      {reasonModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/55 p-4 backdrop-blur-sm">
          <div className="luxury-card w-full max-w-md rounded-2xl p-6 shadow-elevated">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-display text-2xl font-bold capitalize text-charcoal">
                {reasonModal.targetStatus} {reasonModal.vendor.business_name}
              </h3>
              <button type="button" onClick={() => setReasonModal(null)}><X className="h-4 w-4" /></button>
            </div>
            <textarea
              rows={3}
              value={reasonText}
              onChange={(e) => setReasonText(e.target.value)}
              placeholder="Provide reason for audit trail and vendor notice..."
              className="luxury-input"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={() => setReasonModal(null)} className="btn-secondary">Cancel</button>
              <button
                type="button"
                onClick={() => updateApproval(reasonModal.vendor.id, reasonModal.targetStatus, { reason: reasonText })}
                className="btn-primary"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
