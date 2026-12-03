import React, { useEffect, useState } from 'react';
import { Edit2, Plus, Trash2, X } from 'lucide-react';
import { api } from '../../api/client';
import { Category } from '../../types';
import { ConfirmModal } from '../../components/ConfirmModal';
import { useMarketplace } from '../../context/MarketplaceContext';

export function AdminCategoriesPage() {
  const { notify } = useMarketplace();
  const [categories, setCategories] = useState<Category[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [displayOrder, setDisplayOrder] = useState(1);
  const [isActive, setIsActive] = useState(true);

  const load = () => {
    api.get<Category[]>('/categories?include_inactive=true').then(setCategories);
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setDescription('');
    setDisplayOrder(categories.length + 1);
    setIsActive(true);
    setModalOpen(true);
  };

  const openEdit = (c: Category) => {
    setEditing(c);
    setName(c.name);
    setDescription(c.description || '');
    setDisplayOrder(c.display_order);
    setIsActive(c.is_active);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editing) {
        await api.put(`/admin/categories/${editing.id}`, {
          name,
          description,
          display_order: Number(displayOrder),
          is_active: isActive,
        });
        notify('Category updated.', 'success');
      } else {
        await api.post('/admin/categories', {
          name,
          description,
          display_order: Number(displayOrder),
          is_active: isActive,
        });
        notify('Category created.', 'success');
      }
      setModalOpen(false);
      load();
    } catch (err: any) {
      notify(err.message || 'Save failed.', 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await api.delete(`/admin/categories/${deleteTarget.id}`);
    notify('Category deleted.', 'info');
    setDeleteTarget(null);
    load();
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-[#e4d7c3] pb-5">
        <div>
          <span className="text-xs font-semibold uppercase tracking-widest text-burgundy">
            Taxonomy Control
          </span>
          <h1 className="font-display mt-1 text-3xl font-bold text-charcoal">Service Categories</h1>
        </div>
        <button type="button" onClick={openCreate} className="btn-primary text-xs">
          <Plus className="h-3.5 w-3.5" /> Add Category
        </button>
      </div>

      <div className="luxury-card overflow-x-auto rounded-2xl">
        <table className="w-full min-w-[600px] text-left text-xs">
          <thead className="border-b border-ivory-200 bg-ivory-50 text-charcoal-500">
            <tr>
              <th className="px-4 py-3 font-semibold">Order</th>
              <th className="px-4 py-3 font-semibold">Category Name</th>
              <th className="px-4 py-3 font-semibold">Studios</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ivory-200">
            {categories.map((c) => (
              <tr key={c.id}>
                <td className="px-4 py-3 text-charcoal-500">#{c.display_order}</td>
                <td className="px-4 py-3">
                  <p className="font-bold text-charcoal">{c.name}</p>
                  <p className="text-[11px] text-charcoal-500">{c.description}</p>
                </td>
                <td className="px-4 py-3 font-semibold text-burgundy">{c.vendor_count}</td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${c.is_active ? 'bg-forest-100 text-forest-700' : 'bg-charcoal-50 text-charcoal-500'}`}>
                    {c.is_active ? 'Active' : 'Hidden'}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="inline-flex gap-1.5">
                    <button type="button" onClick={() => openEdit(c)} className="btn-secondary px-2.5 py-1 text-[11px]">
                      <Edit2 className="h-3 w-3" /> Edit
                    </button>
                    <button type="button" onClick={() => setDeleteTarget(c)} className="btn-secondary px-2.5 py-1 text-[11px] text-burgundy">
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/55 p-4 backdrop-blur-sm">
          <div className="luxury-card w-full max-w-md rounded-2xl p-6 shadow-elevated">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold text-charcoal">
                {editing ? 'Edit Category' : 'New Category'}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)}><X className="h-4 w-4" /></button>
            </div>
            <form onSubmit={handleSave} className="space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-medium">Category Name *</label>
                <input type="text" required value={name} onChange={(e) => setName(e.target.value)} className="luxury-input" />
              </div>
              <div>
                <label className="mb-1 block font-medium">Description</label>
                <textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} className="luxury-input" />
              </div>
              <div>
                <label className="mb-1 block font-medium">Display Order</label>
                <input type="number" min={0} value={displayOrder} onChange={(e) => setDisplayOrder(Number(e.target.value))} className="luxury-input" />
              </div>
              <label className="flex items-center gap-2 font-medium">
                <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} className="accent-burgundy" />
                Active in marketplace navigation
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
                <button type="submit" className="btn-primary">Save Category</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title={`Delete "${deleteTarget?.name}"?`}
        message="Vendors linked exclusively to this category will lose the tag."
        confirmLabel="Delete"
        danger
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
