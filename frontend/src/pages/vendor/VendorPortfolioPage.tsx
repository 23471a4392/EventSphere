import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Image as ImageIcon, Pencil, Star, Trash2, Upload, X } from 'lucide-react';
import { api, resolveAssetUrl } from '../../api/client';
import { PortfolioImage, VendorDetail } from '../../types';
import { ConfirmModal } from '../../components/ConfirmModal';
import { useMarketplace } from '../../context/MarketplaceContext';

export function VendorPortfolioPage() {
  const { notify } = useMarketplace();
  const [images, setImages] = useState<PortfolioImage[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<PortfolioImage | null>(null);
  const [editTarget, setEditTarget] = useState<PortfolioImage | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editCaption, setEditCaption] = useState('');
  const [editEventType, setEditEventType] = useState('');
  const [editOrder, setEditOrder] = useState(0);
  const [savingEdit, setSavingEdit] = useState(false);

  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [eventType, setEventType] = useState('Wedding');
  const [isCover, setIsCover] = useState(false);

  const load = () => {
    setLoading(true);
    api
      .get<VendorDetail>('/vendors/me/profile')
      .then((v) => setImages(v.portfolio_images || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      notify('Please choose an image file (JPG, PNG, or WEBP).', 'error');
      return;
    }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('title', title);
      fd.append('caption', caption);
      fd.append('event_type', eventType);
      fd.append('is_cover', String(isCover));
      await api.post('/vendors/me/portfolio', fd);
      notify('Portfolio image uploaded!', 'success');
      setFile(null);
      setTitle('');
      setCaption('');
      setIsCover(false);
      load();
    } catch (err: any) {
      notify(err.message || 'Upload failed.', 'error');
    } finally {
      setUploading(false);
    }
  };

  const setCover = async (id: number) => {
    await api.put(`/vendors/me/portfolio/${id}/cover`);
    notify('Cover photo updated.', 'success');
    load();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await api.delete(`/vendors/me/portfolio/${deleteTarget.id}`);
    notify('Image deleted.', 'info');
    setDeleteTarget(null);
    load();
  };

  const openEdit = (img: PortfolioImage) => {
    setEditTarget(img);
    setEditTitle(img.title);
    setEditCaption(img.caption || '');
    setEditEventType(img.event_type || '');
    setEditOrder(img.display_order);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget || !editTitle.trim()) return;
    setSavingEdit(true);
    try {
      await api.patch(`/vendors/me/portfolio/${editTarget.id}`, {
        title: editTitle.trim(),
        caption: editCaption.trim(),
        event_type: editEventType.trim(),
        display_order: editOrder,
      });
      notify('Portfolio photo details updated.', 'success');
      setEditTarget(null);
      load();
    } catch (err: any) {
      notify(err.message || 'Could not update photo details.', 'error');
    } finally {
      setSavingEdit(false);
    }
  };

  const nudgeOrder = async (img: PortfolioImage, delta: number) => {
    const nextOrder = Math.max(0, img.display_order + delta);
    try {
      await api.patch(`/vendors/me/portfolio/${img.id}`, { display_order: nextOrder });
      load();
    } catch (err: any) {
      notify(err.message || 'Reorder failed.', 'error');
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6 border-b border-[#e4d7c3] pb-5">
        <span className="text-xs font-semibold uppercase tracking-widest text-burgundy">
          Visual Showcase
        </span>
        <h1 className="font-display mt-1 text-3xl font-bold text-charcoal">Portfolio Gallery</h1>
        <p className="mt-1 text-sm text-charcoal-600">
          Upload verified JPG, PNG, or WEBP photography (max 5 MB per image) to showcase your studio work.
        </p>
      </div>

      {/* Upload Form */}
      <form onSubmit={handleUpload} className="luxury-card mb-7 grid grid-cols-1 gap-3 rounded-2xl p-5 sm:grid-cols-12">
        <div className="sm:col-span-4">
          <label className="mb-1 block text-xs font-medium">Image File *</label>
          <input
            type="file"
            accept=".jpg,.jpeg,.png,.webp"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="luxury-input py-1.5 text-xs"
          />
        </div>
        <div className="sm:col-span-3">
          <label className="mb-1 block text-xs font-medium">Photo Title *</label>
          <input type="text" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Udaipur Sunset Mandap" className="luxury-input text-xs" />
        </div>
        <div className="sm:col-span-3">
          <label className="mb-1 block text-xs font-medium">Event Type</label>
          <input type="text" value={eventType} onChange={(e) => setEventType(e.target.value)} className="luxury-input text-xs" />
        </div>
        <div className="flex items-end sm:col-span-2">
          <button type="submit" disabled={uploading} className="btn-primary w-full text-xs">
            <Upload className="h-3.5 w-3.5" /> {uploading ? 'Uploading...' : 'Upload'}
          </button>
        </div>
        <div className="sm:col-span-9">
          <input type="text" value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="Optional caption or venue credit..." className="luxury-input text-xs" />
        </div>
        <label className="flex items-center gap-2 text-xs font-medium sm:col-span-3">
          <input type="checkbox" checked={isCover} onChange={(e) => setIsCover(e.target.checked)} className="accent-burgundy" />
          Set as Studio Cover
        </label>
      </form>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-56 animate-pulse rounded-xl bg-ivory-200" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {images.map((img) => (
            <div key={img.id} className="luxury-card overflow-hidden rounded-xl">
              <div className="relative aspect-[16/10] bg-burgundy-900">
                <img src={resolveAssetUrl(img.image_url)} alt={img.title} className="h-full w-full object-cover" />
                {img.is_cover && (
                  <span className="absolute left-2 top-2 rounded-full bg-gold px-2.5 py-0.5 text-[10px] font-bold text-charcoal">
                    Studio Cover
                  </span>
                )}
              </div>
              <div className="p-3.5">
                <h2 className="font-display text-lg font-bold text-charcoal">{img.title}</h2>
                {img.caption && <p className="text-xs text-charcoal-500">{img.caption}</p>}
                <div className="mt-3 flex items-center justify-between border-t border-ivory-200 pt-2.5 text-xs">
                  {!img.is_cover ? (
                    <button type="button" onClick={() => setCover(img.id)} className="inline-flex items-center gap-1 font-medium text-burgundy hover:underline">
                      <Star className="h-3.5 w-3.5" /> Make Cover
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-forest font-medium">
                      <ImageIcon className="h-3.5 w-3.5" /> Active Cover
                    </span>
                  )}
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      title="Move earlier"
                      onClick={() => nudgeOrder(img, -1)}
                      className="rounded p-1 text-charcoal-400 hover:bg-ivory-200 hover:text-charcoal"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Move later"
                      onClick={() => nudgeOrder(img, 1)}
                      className="rounded p-1 text-charcoal-400 hover:bg-ivory-200 hover:text-charcoal"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Edit details"
                      onClick={() => openEdit(img)}
                      className="rounded p-1 text-charcoal-400 hover:bg-ivory-200 hover:text-burgundy"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Delete photo"
                      onClick={() => setDeleteTarget(img)}
                      className="rounded p-1 text-charcoal-400 hover:bg-ivory-200 hover:text-burgundy"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Portfolio Photo?"
        message={`Remove "${deleteTarget?.title}" from your studio gallery?`}
        confirmLabel="Delete"
        danger
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      {editTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/55 p-4 backdrop-blur-sm">
          <div className="luxury-card w-full max-w-md rounded-2xl p-6 shadow-elevated">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-display text-2xl font-bold text-charcoal">Edit Photo Details</h3>
              <button type="button" onClick={() => setEditTarget(null)}>
                <X className="h-4 w-4 text-charcoal-500" />
              </button>
            </div>
            <form onSubmit={handleSaveEdit} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium">Title *</label>
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="luxury-input"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Event Type</label>
                <input
                  type="text"
                  value={editEventType}
                  onChange={(e) => setEditEventType(e.target.value)}
                  className="luxury-input"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Caption</label>
                <textarea
                  rows={2}
                  value={editCaption}
                  onChange={(e) => setEditCaption(e.target.value)}
                  className="luxury-input"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Display Priority (lower shows first)</label>
                <input
                  type="number"
                  min={0}
                  max={9999}
                  value={editOrder}
                  onChange={(e) => setEditOrder(Number(e.target.value) || 0)}
                  className="luxury-input"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setEditTarget(null)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={savingEdit} className="btn-primary">
                  {savingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
