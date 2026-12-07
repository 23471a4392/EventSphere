import React, { useEffect, useState } from 'react';
import { Download, Search, ShieldAlert, UserCheck, X } from 'lucide-react';
import { api } from '../../api/client';
import { UserSummary } from '../../types';
import { useMarketplace } from '../../context/MarketplaceContext';

export function AdminCustomersPage() {
  const { notify } = useMarketplace();
  const [customers, setCustomers] = useState<UserSummary[]>([]);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [suspendTarget, setSuspendTarget] = useState<UserSummary | null>(null);
  const [reason, setReason] = useState('');

  const load = () => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), limit: '15' });
    if (status !== 'all') params.set('status', status);
    if (q.trim()) params.set('q', q.trim());
    api
      .get<{ items: UserSummary[]; total_pages: number }>(`/admin/customers?${params.toString()}`)
      .then((res) => {
        setCustomers(res.items);
        setTotalPages(res.total_pages);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [q, status, page]);

  const toggleSuspend = async (userId: number, isSuspended: boolean, reasonText?: string) => {
    try {
      await api.patch(`/admin/users/${userId}/suspend`, {
        is_suspended: isSuspended,
        reason: reasonText,
      });
      notify(isSuspended ? 'Customer suspended.' : 'Customer reactivated.', 'success');
      setSuspendTarget(null);
      setReason('');
      load();
    } catch (err: any) {
      notify(err.message || 'Action failed.', 'error');
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-[#e4d7c3] pb-5">
        <div>
          <span className="text-xs font-semibold uppercase tracking-widest text-burgundy">
            Client Directory
          </span>
          <h1 className="font-display mt-1 text-3xl font-bold text-charcoal">Manage Customers</h1>
        </div>
        <button
          type="button"
          onClick={() => {
            const params = new URLSearchParams();
            if (status !== 'all') params.set('status', status);
            if (q.trim()) params.set('q', q.trim());
            const qs = params.toString();
            api.downloadCsv(`/admin/customers/export/csv${qs ? `?${qs}` : ''}`, 'eventsphere_customers.csv');
          }}
          className="btn-secondary text-xs"
        >
          <Download className="h-3.5 w-3.5" /> Export Customers CSV
        </button>
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1.5">
          {['all', 'active', 'suspended'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => { setStatus(st); setPage(1); }}
              className={`rounded-full border px-3 py-1 text-xs font-medium capitalize ${
                status === st ? 'border-burgundy bg-burgundy text-ivory-50' : 'border-[#dfd2be] bg-ivory-50'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
        <div className="relative w-64">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-charcoal-400" />
          <input
            type="text"
            value={q}
            onChange={(e) => { setQ(e.target.value); setPage(1); }}
            placeholder="Search name or email..."
            className="luxury-input pl-8 text-xs"
          />
        </div>
      </div>

      <div className="luxury-card overflow-x-auto rounded-2xl">
        <table className="w-full min-w-[640px] text-left text-xs">
          <thead className="border-b border-ivory-200 bg-ivory-50 text-charcoal-500">
            <tr>
              <th className="px-4 py-3 font-semibold">Name</th>
              <th className="px-4 py-3 font-semibold">Email</th>
              <th className="px-4 py-3 font-semibold">Phone</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ivory-200">
            {loading ? (
              <tr><td colSpan={5} className="p-6 text-center text-charcoal-400">Loading...</td></tr>
            ) : customers.length === 0 ? (
              <tr><td colSpan={5} className="p-6 text-center text-charcoal-400">No customers found.</td></tr>
            ) : (
              customers.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-3 font-semibold text-charcoal">{c.full_name}</td>
                  <td className="px-4 py-3 text-charcoal-600">{c.email}</td>
                  <td className="px-4 py-3 text-charcoal-500">{c.phone || '—'}</td>
                  <td className="px-4 py-3">
                    {c.is_suspended ? (
                      <span className="rounded-full bg-burgundy-100 px-2.5 py-0.5 text-[11px] font-medium text-burgundy">
                        Suspended
                      </span>
                    ) : (
                      <span className="rounded-full bg-forest-100 px-2.5 py-0.5 text-[11px] font-medium text-forest-700">
                        Active
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {c.is_suspended ? (
                      <button type="button" onClick={() => toggleSuspend(c.id, false)} className="btn-forest px-2.5 py-1 text-[11px]">
                        <UserCheck className="h-3 w-3" /> Reactivate
                      </button>
                    ) : (
                      <button type="button" onClick={() => setSuspendTarget(c)} className="btn-secondary px-2.5 py-1 text-[11px] text-burgundy">
                        <ShieldAlert className="h-3 w-3" /> Suspend
                      </button>
                    )}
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

      {suspendTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/55 p-4 backdrop-blur-sm">
          <div className="luxury-card w-full max-w-md rounded-2xl p-6 shadow-elevated">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-display text-2xl font-bold text-charcoal">Suspend {suspendTarget.full_name}</h3>
              <button type="button" onClick={() => setSuspendTarget(null)}><X className="h-4 w-4" /></button>
            </div>
            <textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Suspension reason..." className="luxury-input" />
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={() => setSuspendTarget(null)} className="btn-secondary">Cancel</button>
              <button type="button" onClick={() => toggleSuspend(suspendTarget.id, true, reason)} className="btn-primary">Confirm Suspend</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
