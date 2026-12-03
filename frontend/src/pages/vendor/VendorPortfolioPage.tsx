import React, { useEffect, useState } from 'react';
import { Image as ImageIcon, Star, Trash2, Upload } from 'lucide-react';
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
                  <button type="button" onClick={() => setDeleteTarget(img)} className="text-charcoal-400 hover:text-burgundy">
                    <Trash2 className="h-4 w-4" />
                  </button>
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
    </div>
  );
}
