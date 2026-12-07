import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Circle, KeyRound, Save, Store } from 'lucide-react';
import { api } from '../../api/client';
import { Category, VendorDetail } from '../../types';
import { PasswordInput } from '../../components/PasswordInput';
import { useMarketplace } from '../../context/MarketplaceContext';

export function VendorProfilePage() {
  const { notify } = useMarketplace();
  const [categories, setCategories] = useState<Category[]>([]);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [tagline, setTagline] = useState('');
  const [description, setDescription] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [address, setAddress] = useState('');
  const [yearsExperience, setYearsExperience] = useState(1);
  const [startingPrice, setStartingPrice] = useState(0);
  const [maxCapacity, setMaxCapacity] = useState(300);
  const [responseHours, setResponseHours] = useState(4);
  const [website, setWebsite] = useState('');
  const [instagram, setInstagram] = useState('');
  const [selectedCats, setSelectedCats] = useState<number[]>([]);
  const [saving, setSaving] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pkgCount, setPkgCount] = useState(0);
  const [photoCount, setPhotoCount] = useState(0);

  useEffect(() => {
    Promise.all([
      api.get<Category[]>('/categories'),
      api.get<VendorDetail>('/vendors/me/profile'),
    ]).then(([cats, vp]) => {
      setCategories(cats);
      setFullName(vp.owner_name || '');
      setPhone(vp.owner_phone || '');
      setBusinessName(vp.business_name);
      setTagline(vp.tagline || '');
      setDescription(vp.description || '');
      setCity(vp.city);
      setStateName(vp.state || '');
      setAddress(vp.address || '');
      setYearsExperience(vp.years_experience);
      setStartingPrice(vp.starting_price);
      setMaxCapacity(vp.max_capacity || 300);
      setResponseHours(vp.response_time_hours);
      setWebsite(vp.website || '');
      setInstagram(vp.instagram || '');
      setSelectedCats(vp.categories.map((c) => c.id));
      setPkgCount((vp.packages || []).length);
      setPhotoCount((vp.portfolio_images || []).length);
    });
  }, []);

  const completeness = useMemo(() => {
    const checks = [
      { label: 'Studio tagline added', done: tagline.trim().length > 3 },
      { label: 'Detailed studio bio written', done: description.trim().length > 20 },
      { label: 'Address & city configured', done: Boolean(city.trim() && address.trim()) },
      { label: 'At least 1 service category linked', done: selectedCats.length > 0 },
      { label: 'Website or Instagram listed', done: Boolean(website.trim() || instagram.trim()) },
      { label: 'Packages & portfolio gallery populated', done: pkgCount > 0 && photoCount > 0 },
    ];
    const score = Math.round((checks.filter((c) => c.done).length / checks.length) * 100);
    return { checks, score };
  }, [tagline, description, city, address, selectedCats, website, instagram, pkgCount, photoCount]);

  const toggleCat = (id: number) => {
    setSelectedCats((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/vendors/me/profile', {
        full_name: fullName,
        phone,
        business_name: businessName,
        tagline,
        description,
        city,
        state: stateName,
        address,
        years_experience: Number(yearsExperience),
        starting_price: Number(startingPrice),
        max_capacity: Number(maxCapacity),
        response_time_hours: Number(responseHours),
        website,
        instagram,
        category_ids: selectedCats,
      });
      notify('Studio profile & settings updated.', 'success');
    } catch (err: any) {
      notify(err.message || 'Update failed.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePass = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/auth/change-password', {
        current_password: currentPassword,
        new_password: newPassword,
      });
      notify('Password updated!', 'success');
      setCurrentPassword('');
      setNewPassword('');
    } catch (err: any) {
      notify(err.message || 'Could not update password.', 'error');
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6 border-b border-[#e4d7c3] pb-5">
        <span className="text-xs font-semibold uppercase tracking-widest text-burgundy">
          Studio Configuration
        </span>
        <h1 className="font-display mt-1 text-3xl font-bold text-charcoal">
          Business Profile & Settings
        </h1>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form onSubmit={handleSave} className="luxury-card space-y-4 rounded-2xl p-6 lg:col-span-8">
          <div className="flex items-center gap-2 border-b border-ivory-200 pb-3">
            <Store className="h-4 w-4 text-burgundy" />
            <h2 className="font-display text-2xl font-bold text-charcoal">Studio Information</h2>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium">Business Name *</label>
              <input type="text" required value={businessName} onChange={(e) => setBusinessName(e.target.value)} className="luxury-input" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Owner / Lead Name *</label>
              <input type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)} className="luxury-input" />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium">Tagline</label>
              <input type="text" value={tagline} onChange={(e) => setTagline(e.target.value)} className="luxury-input" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Phone</label>
              <input type="text" value={phone} onChange={(e) => setPhone(e.target.value)} className="luxury-input" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">City *</label>
              <input type="text" required value={city} onChange={(e) => setCity(e.target.value)} className="luxury-input" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">State</label>
              <input type="text" value={stateName} onChange={(e) => setStateName(e.target.value)} className="luxury-input" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Street Address</label>
              <input type="text" value={address} onChange={(e) => setAddress(e.target.value)} className="luxury-input" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Starting Price (INR)</label>
              <input type="number" min={0} value={startingPrice} onChange={(e) => setStartingPrice(Number(e.target.value))} className="luxury-input" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Experience (Years)</label>
              <input type="number" min={0} value={yearsExperience} onChange={(e) => setYearsExperience(Number(e.target.value))} className="luxury-input" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Max Guest Capacity</label>
              <input type="number" min={1} value={maxCapacity} onChange={(e) => setMaxCapacity(Number(e.target.value))} className="luxury-input" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Response SLA (Hours)</label>
              <input type="number" min={1} max={72} value={responseHours} onChange={(e) => setResponseHours(Number(e.target.value))} className="luxury-input" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Website</label>
              <input type="text" value={website} onChange={(e) => setWebsite(e.target.value)} className="luxury-input" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Instagram</label>
              <input type="text" value={instagram} onChange={(e) => setInstagram(e.target.value)} className="luxury-input" />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">About Your Studio</label>
            <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className="luxury-input" />
          </div>

          <div>
            <label className="mb-2 block text-xs font-medium">Service Categories</label>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {categories.map((cat) => {
                const active = selectedCats.includes(cat.id);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => toggleCat(cat.id)}
                    className={`rounded-lg border px-2.5 py-1.5 text-left text-xs font-medium ${
                      active ? 'border-burgundy bg-burgundy text-ivory-50' : 'border-[#dfd2be] bg-ivory text-charcoal'
                    }`}
                  >
                    {cat.name}
                  </button>
                );
              })}
            </div>
          </div>

          <button type="submit" disabled={saving} className="btn-primary">
            <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save Business Profile'}
          </button>
        </form>

        <div className="space-y-6 lg:col-span-4">
          <div className="luxury-card rounded-2xl p-6">
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="font-bold uppercase tracking-wider text-burgundy">
                Studio Readiness
              </span>
              <span className="font-bold text-charcoal">{completeness.score}%</span>
            </div>
            <div className="mb-4 h-2 overflow-hidden rounded-full bg-ivory-200">
              <div
                className="h-full rounded-full bg-forest transition-all"
                style={{ width: `${completeness.score}%` }}
              />
            </div>
            <ul className="space-y-2 text-xs">
              {completeness.checks.map((chk) => (
                <li key={chk.label} className="flex items-center gap-2">
                  {chk.done ? (
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-forest" />
                  ) : (
                    <Circle className="h-3.5 w-3.5 shrink-0 text-charcoal-400" />
                  )}
                  <span className={chk.done ? 'text-charcoal' : 'text-charcoal-500'}>
                    {chk.label}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <form onSubmit={handleChangePass} className="luxury-card h-fit space-y-4 rounded-2xl p-6">
            <div className="flex items-center gap-2 border-b border-ivory-200 pb-3">
              <KeyRound className="h-4 w-4 text-burgundy" />
              <h2 className="font-display text-2xl font-bold text-charcoal">Account Password</h2>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Current Password *</label>
              <PasswordInput required value={currentPassword} onChange={setCurrentPassword} ariaLabel="Vendor current password" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">New Password *</label>
              <PasswordInput required minLength={6} showStrength value={newPassword} onChange={setNewPassword} ariaLabel="Vendor new password" />
            </div>
            <button type="submit" className="btn-secondary w-full">Update Password</button>
          </form>
        </div>
      </div>
    </div>
  );
}
