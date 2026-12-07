import React, { useEffect, useState } from 'react';
import { Bell, CheckCircle2, Download, KeyRound, Save, User } from 'lucide-react';
import { api } from '../api/client';
import { PasswordInput } from '../components/PasswordInput';
import { useAuth } from '../context/AuthContext';
import { useMarketplace } from '../context/MarketplaceContext';

const PREF_LABELS: Array<{ key: string; label: string; desc: string }> = [
  { key: 'booking_updates', label: 'Booking Status Updates', desc: 'Confirmations, rejections, and milestone progress' },
  { key: 'quotation_alerts', label: 'Quotation Alerts', desc: 'New proposals and expiry reminders' },
  { key: 'messages', label: 'Direct Messages', desc: 'Replies from vendor studios' },
  { key: 'promotions', label: 'Seasonal Curations', desc: 'Featured venue & seasonal highlights' },
];

export function CustomerProfilePage() {
  const { user, customerProfile, refreshMe } = useAuth();
  const { notify } = useMarketplace();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [defaultBudget, setDefaultBudget] = useState('');
  const [bio, setBio] = useState('');
  const [notifPrefs, setNotifPrefs] = useState<Record<string, boolean>>({
    booking_updates: true,
    quotation_alerts: true,
    messages: true,
    promotions: false,
  });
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
      if (customerProfile.notification_preferences) {
        setNotifPrefs((prev) => ({ ...prev, ...customerProfile.notification_preferences }));
      }
    }
  }, [user, customerProfile]);

  const togglePref = (key: string) => {
    setNotifPrefs((prev) => ({ ...prev, [key]: !prev[key] }));
  };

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
        notification_preferences: notifPrefs,
      });
      await refreshMe();
      notify('Profile & notification preferences saved.', 'success');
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

  const readinessChecks = [
    { label: 'Full Name', done: Boolean(fullName.trim()) },
    { label: 'Phone', done: Boolean(phone.trim()) },
    { label: 'City', done: Boolean(city.trim()) },
    { label: 'State', done: Boolean(stateName.trim()) },
    { label: 'Budget', done: Number(defaultBudget) > 0 },
    { label: 'Event Bio', done: Boolean(bio.trim()) },
  ];
  const readinessPct = Math.round(
    (readinessChecks.filter((c) => c.done).length / readinessChecks.length) * 100
  );

  const handleDownloadProfileJson = () => {
    const payload = {
      exported_at: new Date().toISOString(),
      email: user?.email || '',
      full_name: fullName,
      phone,
      city,
      state: stateName,
      default_budget: defaultBudget ? Number(defaultBudget) : null,
      bio,
      notification_preferences: notifPrefs,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'eventsphere-customer-profile.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    notify('Profile data downloaded as JSON.', 'success');
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-[#e4d7c3] pb-5">
        <div>
          <span className="text-xs font-semibold uppercase tracking-widest text-burgundy">
            Account Preferences
          </span>
          <h1 className="font-display mt-1 text-3xl font-bold text-charcoal">
            Profile & Security Settings
          </h1>
        </div>
        <button
          type="button"
          onClick={handleDownloadProfileJson}
          className="btn-secondary text-xs"
        >
          <Download className="h-3.5 w-3.5" /> Export My Profile
        </button>
      </div>

      {/* Profile Readiness Meter */}
      <div className="luxury-card mb-6 rounded-2xl p-5">
        <div className="mb-2 flex items-center justify-between text-xs">
          <span className="font-semibold text-charcoal">Profile Readiness</span>
          <span className="font-bold text-burgundy">{readinessPct}% complete</span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-ivory-200">
          <div
            className="h-full rounded-full bg-burgundy transition-all duration-300"
            style={{ width: `${readinessPct}%` }}
          />
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {readinessChecks.map((item) => (
            <span
              key={item.label}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                item.done
                  ? 'border border-forest/30 bg-forest-50 text-forest'
                  : 'border border-ivory-300 bg-ivory-50 text-charcoal-500'
              }`}
            >
              <CheckCircle2 className="h-3 w-3" />
              {item.label}
            </span>
          ))}
        </div>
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

          <div className="border-t border-ivory-200 pt-4">
            <div className="mb-2.5 flex items-center gap-2">
              <Bell className="h-4 w-4 text-burgundy" />
              <h3 className="font-display text-lg font-bold text-charcoal">Notification Preferences</h3>
            </div>
            <div className="space-y-2">
              {PREF_LABELS.map((item) => (
                <label
                  key={item.key}
                  className="flex cursor-pointer items-start justify-between gap-3 rounded-lg border border-ivory-200 bg-ivory p-2.5 text-xs"
                >
                  <div>
                    <span className="font-semibold text-charcoal">{item.label}</span>
                    <p className="text-[11px] text-charcoal-500">{item.desc}</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(notifPrefs[item.key])}
                    onChange={() => togglePref(item.key)}
                    className="mt-0.5 h-4 w-4 accent-burgundy"
                  />
                </label>
              ))}
            </div>
          </div>

          <button type="submit" disabled={saving} className="btn-primary">
            <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save Profile & Preferences'}
          </button>
        </form>

        <form onSubmit={handleChangePassword} className="luxury-card h-fit space-y-4 rounded-2xl p-6 md:col-span-5">
          <div className="flex items-center gap-2 border-b border-ivory-200 pb-3">
            <KeyRound className="h-4 w-4 text-burgundy" />
            <h2 className="font-display text-2xl font-bold text-charcoal">Change Password</h2>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Current Password *</label>
            <PasswordInput required value={currentPassword} onChange={setCurrentPassword} ariaLabel="Current Password" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">New Password *</label>
            <PasswordInput required minLength={6} showStrength value={newPassword} onChange={setNewPassword} ariaLabel="New Password" />
          </div>
          <button type="submit" disabled={changingPass} className="btn-secondary w-full">
            {changingPass ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </div>
    </div>
  );
}
