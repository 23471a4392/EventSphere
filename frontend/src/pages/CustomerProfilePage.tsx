import React, { useEffect, useState } from 'react';
import { KeyRound, Save, User } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useMarketplace } from '../context/MarketplaceContext';

export function CustomerProfilePage() {
  const { user, customerProfile, refreshMe } = useAuth();
  const { notify } = useMarketplace();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [defaultBudget, setDefaultBudget] = useState('');
  const [bio, setBio] = useState('');
  const [saving, setSaving] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [changingPass, setChangingPass] = useState(false);

  useEffect(() => {
    if (user) {
      setFullName(user.full_name || '');
      setPhone(user.phone || '');
    }
    if (customerProfile) {
      setCity(customerProfile.city || '');
      setStateName(customerProfile.state || '');
      setDefaultBudget(customerProfile.default_budget ? String(customerProfile.default_budget) : '');
      setBio(customerProfile.bio || '');
    }
  }, [user, customerProfile]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/auth/me/customer-profile', {
        full_name: fullName,
        phone,
        city,
        state: stateName,
        default_budget: defaultBudget ? Number(defaultBudget) : null,
        bio,
      });
      await refreshMe();
      notify('Profile preferences saved.', 'success');
    } catch (err: any) {
      notify(err.message || 'Could not update profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setChangingPass(true);
    try {
      await api.post('/auth/change-password', {
        current_password: currentPassword,
        new_password: newPassword,
      });
      notify('Password updated successfully.', 'success');
      setCurrentPassword('');
      setNewPassword('');
    } catch (err: any) {
      notify(err.message || 'Password update failed.', 'error');
    } finally {
      setChangingPass(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <div className="mb-6 border-b border-[#e4d7c3] pb-5">
        <span className="text-xs font-semibold uppercase tracking-widest text-burgundy">
          Account Preferences
        </span>
        <h1 className="font-display mt-1 text-3xl font-bold text-charcoal">
          Profile & Security Settings
        </h1>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
        <form onSubmit={handleSaveProfile} className="luxury-card space-y-4 rounded-2xl p-6 md:col-span-7">
          <div className="flex items-center gap-2 border-b border-ivory-200 pb-3">
            <User className="h-4 w-4 text-burgundy" />
            <h2 className="font-display text-2xl font-bold text-charcoal">Personal Details</h2>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">Full Name *</label>
            <input type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)} className="luxury-input" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium">Email</label>
              <input type="email" disabled value={user?.email || ''} className="luxury-input bg-ivory-200/60 opacity-75" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Phone</label>
              <input type="text" value={phone} onChange={(e) => setPhone(e.target.value)} className="luxury-input" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium">City</label>
              <input type="text" value={city} onChange={(e) => setCity(e.target.value)} className="luxury-input" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">State</label>
              <input type="text" value={stateName} onChange={(e) => setStateName(e.target.value)} className="luxury-input" />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Typical Celebration Budget (INR)</label>
            <input type="number" min={0} value={defaultBudget} onChange={(e) => setDefaultBudget(e.target.value)} className="luxury-input" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Event Preferences / Bio</label>
            <textarea rows={3} value={bio} onChange={(e) => setBio(e.target.value)} className="luxury-input" />
          </div>
          <button type="submit" disabled={saving} className="btn-primary">
            <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </form>

        <form onSubmit={handleChangePassword} className="luxury-card h-fit space-y-4 rounded-2xl p-6 md:col-span-5">
          <div className="flex items-center gap-2 border-b border-ivory-200 pb-3">
            <KeyRound className="h-4 w-4 text-burgundy" />
            <h2 className="font-display text-2xl font-bold text-charcoal">Change Password</h2>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Current Password *</label>
            <input type="password" required value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} className="luxury-input" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">New Password *</label>
            <input type="password" required minLength={6} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="luxury-input" />
          </div>
          <button type="submit" disabled={changingPass} className="btn-secondary w-full">
            {changingPass ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </div>
    </div>
  );
}
