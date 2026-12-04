import React, { useEffect, useState } from 'react';
import { Copy, Edit2, Package, Plus, Sparkles, Trash2, X } from 'lucide-react';
import { api, formatCurrency } from '../../api/client';
import { Service, ServicePackage, VendorDetail } from '../../types';
import { ConfirmModal } from '../../components/ConfirmModal';
import { useMarketplace } from '../../context/MarketplaceContext';

export function VendorPackagesPage() {
  const { notify } = useMarketplace();
  const [vendor, setVendor] = useState<VendorDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'packages' | 'services'>('packages');

  // Package Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPkg, setEditingPkg] = useState<ServicePackage | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ServicePackage | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState(50000);
  const [durationHours, setDurationHours] = useState(8);
  const [maxGuests, setMaxGuests] = useState(250);
  const [deliverablesText, setDeliverablesText] = useState('');
  const [isPopular, setIsPopular] = useState(false);

  // Service Modal
  const [svcModalOpen, setSvcModalOpen] = useState(false);
  const [editingSvc, setEditingSvc] = useState<Service | null>(null);
  const [deleteSvcTarget, setDeleteSvcTarget] = useState<Service | null>(null);
  const [svcName, setSvcName] = useState('');
  const [svcDesc, setSvcDesc] = useState('');
  const [svcPrice, setSvcPrice] = useState(25000);
  const [svcUnit, setSvcUnit] = useState('per_event');
  const [svcCatId, setSvcCatId] = useState<string>('');

  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    api
      .get<VendorDetail>('/vendors/me/profile')
      .then(setVendor)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setEditingPkg(null);
    setName('');
    setDescription('');
    setPrice(50000);
    setDurationHours(8);
    setMaxGuests(250);
    setDeliverablesText('Lead team coverage\nPre-event consultation\nDigital gallery / deliverables');
    setIsPopular(false);
    setModalOpen(true);
  };

  const openEdit = (pkg: ServicePackage) => {
    setEditingPkg(pkg);
    setName(pkg.name);
    setDescription(pkg.description || '');
    setPrice(pkg.price);
    setDurationHours(pkg.duration_hours || 8);
    setMaxGuests(pkg.max_guests || 250);
    setDeliverablesText((pkg.deliverables || []).join('\n'));
    setIsPopular(pkg.is_popular);
    setModalOpen(true);
  };

  const openCreateSvc = () => {
    setEditingSvc(null);
    setSvcName('');
    setSvcDesc('');
    setSvcPrice(25000);
    setSvcUnit('per_event');
    setSvcCatId(vendor?.categories[0] ? String(vendor.categories[0].id) : '');
    setSvcModalOpen(true);
  };

  const openEditSvc = (svc: Service) => {
    setEditingSvc(svc);
    setSvcName(svc.name);
    setSvcDesc(svc.description || '');
    setSvcPrice(svc.base_price);
    setSvcUnit(svc.price_unit);
    setSvcCatId(svc.category_id ? String(svc.category_id) : '');
    setSvcModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const payload = {
      name,
      description,
      price: Number(price),
      duration_hours: Number(durationHours) || null,
      max_guests: Number(maxGuests) || null,
      deliverables: deliverablesText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      is_popular: isPopular,
      is_active: true,
    };
    try {
      if (editingPkg) {
        await api.put(`/vendors/me/packages/${editingPkg.id}`, payload);
        notify('Package updated.', 'success');
      } else {
        await api.post('/vendors/me/packages', payload);
        notify('Package created.', 'success');
      }
      setModalOpen(false);
      load();
    } catch (err: any) {
      notify(err.message || 'Could not save package.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDuplicate = async (pkg: ServicePackage) => {
    setSaving(true);
    try {
      await api.post('/vendors/me/packages', {
        name: `${pkg.name} (Copy)`,
        description: pkg.description || '',
        price: Number(pkg.price),
        duration_hours: pkg.duration_hours || null,
        max_guests: pkg.max_guests || null,
        deliverables: pkg.deliverables || [],
        is_popular: false,
        is_active: true,
      });
      notify(`Duplicated "${pkg.name}".`, 'success');
      load();
    } catch (err: any) {
      notify(err.message || 'Could not duplicate package.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSvc = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const payload = {
      category_id: svcCatId ? Number(svcCatId) : null,
      name: svcName,
      description: svcDesc,
      base_price: Number(svcPrice),
      price_unit: svcUnit,
      is_active: true,
    };
    try {
      if (editingSvc) {
        await api.put(`/vendors/me/services/${editingSvc.id}`, payload);
        notify('Service updated.', 'success');
      } else {
        await api.post('/vendors/me/services', payload);
        notify('Service created.', 'success');
      }
      setSvcModalOpen(false);
      load();
    } catch (err: any) {
      notify(err.message || 'Could not save service.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await api.delete(`/vendors/me/packages/${deleteTarget.id}`);
      notify('Package deleted.', 'info');
      setDeleteTarget(null);
      load();
    } catch (err: any) {
      notify(err.message || 'Delete failed.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSvc = async () => {
    if (!deleteSvcTarget) return;
    setSaving(true);
    try {
      await api.delete(`/vendors/me/services/${deleteSvcTarget.id}`);
      notify('Service deleted.', 'info');
      setDeleteSvcTarget(null);
      load();
    } catch (err: any) {
      notify(err.message || 'Delete failed.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-[#e4d7c3] pb-5">
        <div>
          <span className="text-xs font-semibold uppercase tracking-widest text-burgundy">
            Offerings & Pricing
          </span>
          <h1 className="font-display mt-1 text-3xl font-bold text-charcoal">
            Services & Packages
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={openCreateSvc} className="btn-secondary text-xs">
            <Plus className="h-3.5 w-3.5" /> Add Service
          </button>
          <button type="button" onClick={openCreate} className="btn-primary text-xs">
            <Plus className="h-3.5 w-3.5" /> Add Service Package
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="mb-5 flex gap-2">
        <button
          type="button"
          onClick={() => setActiveTab('packages')}
          className={`rounded-full border px-4 py-1.5 text-xs font-semibold ${
            activeTab === 'packages'
              ? 'border-burgundy bg-burgundy text-ivory-50'
              : 'border-[#dfd2be] bg-ivory-50 text-charcoal-600'
          }`}
        >
          Tiered Packages ({vendor?.packages.length || 0})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('services')}
          className={`rounded-full border px-4 py-1.5 text-xs font-semibold ${
            activeTab === 'services'
              ? 'border-burgundy bg-burgundy text-ivory-50'
              : 'border-[#dfd2be] bg-ivory-50 text-charcoal-600'
          }`}
        >
          Individual Services ({vendor?.services.length || 0})
        </button>
      </div>

      {loading ? (
        <div className="h-48 animate-pulse rounded-xl bg-ivory-200" />
      ) : activeTab === 'packages' ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {(vendor?.packages || []).map((pkg) => (
            <div key={pkg.id} className="luxury-card flex flex-col justify-between rounded-xl p-5">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    {pkg.is_popular && (
                      <span className="mb-1 inline-block rounded-full bg-burgundy px-2 py-0.5 text-[10px] font-semibold text-gold-100">
                        Popular Tier
                      </span>
                    )}
                    <h2 className="font-display text-xl font-bold text-charcoal">{pkg.name}</h2>
                  </div>
                  <span className="font-bold text-burgundy">{formatCurrency(pkg.price)}</span>
                </div>
                <p className="mt-1.5 text-xs text-charcoal-600">{pkg.description}</p>
                <ul className="mt-3 list-disc space-y-1 pl-4 text-xs text-charcoal-700">
                  {(pkg.deliverables || []).map((d, i) => (
                    <li key={i}>{d}</li>
                  ))}
                </ul>
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-ivory-200 pt-3">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleDuplicate(pkg)}
                  className="btn-secondary px-2.5 py-1 text-xs"
                >
                  <Copy className="h-3 w-3" /> Duplicate
                </button>
                <button type="button" onClick={() => openEdit(pkg)} className="btn-secondary px-2.5 py-1 text-xs">
                  <Edit2 className="h-3 w-3" /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(pkg)}
                  className="inline-flex items-center gap-1 rounded-lg border border-burgundy-200 bg-burgundy-50 px-2.5 py-1 text-xs text-burgundy hover:bg-burgundy-100"
                >
                  <Trash2 className="h-3 w-3" /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {(vendor?.services || []).map((svc) => (
            <div key={svc.id} className="luxury-card flex flex-col justify-between rounded-xl p-5">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h2 className="font-display text-xl font-bold text-charcoal">{svc.name}</h2>
                  <div className="text-right">
                    <span className="font-bold text-burgundy">{formatCurrency(svc.base_price)}</span>
                    <span className="block text-[10px] uppercase text-charcoal-400">
                      {svc.price_unit.replace('_', ' ')}
                    </span>
                  </div>
                </div>
                {svc.description && <p className="mt-1.5 text-xs text-charcoal-600">{svc.description}</p>}
              </div>
              <div className="mt-4 flex items-center justify-end gap-2 border-t border-ivory-200 pt-3">
                <button type="button" onClick={() => openEditSvc(svc)} className="btn-secondary px-2.5 py-1 text-xs">
                  <Edit2 className="h-3 w-3" /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteSvcTarget(svc)}
                  className="inline-flex items-center gap-1 rounded-lg border border-burgundy-200 bg-burgundy-50 px-2.5 py-1 text-xs text-burgundy hover:bg-burgundy-100"
                >
                  <Trash2 className="h-3 w-3" /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Package Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/55 p-4 backdrop-blur-sm">
          <div className="luxury-card w-full max-w-lg rounded-2xl p-6 shadow-elevated">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold text-charcoal">
                {editingPkg ? 'Edit Package' : 'Add New Package'}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)}>
                <X className="h-5 w-5 text-charcoal-500" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-medium">Package Name *</label>
                <input type="text" required value={name} onChange={(e) => setName(e.target.value)} className="luxury-input" />
              </div>
              <div>
                <label className="mb-1 block font-medium">Description</label>
                <textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} className="luxury-input" />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="mb-1 block font-medium">Price (INR) *</label>
                  <input type="number" required min={0} value={price} onChange={(e) => setPrice(Number(e.target.value))} className="luxury-input" />
                </div>
                <div>
                  <label className="mb-1 block font-medium">Hours</label>
                  <input type="number" min={1} value={durationHours} onChange={(e) => setDurationHours(Number(e.target.value))} className="luxury-input" />
                </div>
                <div>
                  <label className="mb-1 block font-medium">Max Guests</label>
                  <input type="number" min={1} value={maxGuests} onChange={(e) => setMaxGuests(Number(e.target.value))} className="luxury-input" />
                </div>
              </div>
              <div>
                <label className="mb-1 block font-medium">Deliverables (one per line)</label>
                <textarea rows={4} value={deliverablesText} onChange={(e) => setDeliverablesText(e.target.value)} className="luxury-input" />
              </div>
              <label className="flex items-center gap-2 font-medium">
                <input type="checkbox" checked={isPopular} onChange={(e) => setIsPopular(e.target.checked)} className="accent-burgundy" />
                Highlight as Popular Tier
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
                <button type="submit" disabled={saving} className="btn-primary">
                  <Package className="h-3.5 w-3.5" /> {saving ? 'Saving...' : 'Save Package'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Service Modal */}
      {svcModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/55 p-4 backdrop-blur-sm">
          <div className="luxury-card w-full max-w-md rounded-2xl p-6 shadow-elevated">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold text-charcoal">
                {editingSvc ? 'Edit Individual Service' : 'Add Individual Service'}
              </h2>
              <button type="button" onClick={() => setSvcModalOpen(false)}>
                <X className="h-5 w-5 text-charcoal-500" />
              </button>
            </div>
            <form onSubmit={handleSaveSvc} className="space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-medium">Service Name *</label>
                <input type="text" required value={svcName} onChange={(e) => setSvcName(e.target.value)} className="luxury-input" placeholder="e.g. Live Chaat Counter / Pre-Wedding Shoot" />
              </div>
              <div>
                <label className="mb-1 block font-medium">Category</label>
                <select value={svcCatId} onChange={(e) => setSvcCatId(e.target.value)} className="luxury-input">
                  <option value="">General</option>
                  {(vendor?.categories || []).map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block font-medium">Base Price (INR) *</label>
                  <input type="number" required min={0} value={svcPrice} onChange={(e) => setSvcPrice(Number(e.target.value))} className="luxury-input" />
                </div>
                <div>
                  <label className="mb-1 block font-medium">Pricing Unit</label>
                  <select value={svcUnit} onChange={(e) => setSvcUnit(e.target.value)} className="luxury-input">
                    <option value="per_event">Per Event</option>
                    <option value="per_day">Per Day</option>
                    <option value="per_plate">Per Plate</option>
                    <option value="per_hour">Per Hour</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1 block font-medium">Description</label>
                <textarea rows={2} value={svcDesc} onChange={(e) => setSvcDesc(e.target.value)} className="luxury-input" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setSvcModalOpen(false)} className="btn-secondary">Cancel</button>
                <button type="submit" disabled={saving} className="btn-primary">
                  <Sparkles className="h-3.5 w-3.5" /> {saving ? 'Saving...' : 'Save Service'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title={`Delete "${deleteTarget?.name}"?`}
        message="This removes the package from your studio storefront."
        confirmLabel="Delete Package"
        danger
        loading={saving}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <ConfirmModal
        open={Boolean(deleteSvcTarget)}
        title={`Delete "${deleteSvcTarget?.name}"?`}
        message="This removes the service offering from your studio storefront."
        confirmLabel="Delete Service"
        danger
        loading={saving}
        onConfirm={handleDeleteSvc}
        onCancel={() => setDeleteSvcTarget(null)}
      />
    </div>
  );
}
