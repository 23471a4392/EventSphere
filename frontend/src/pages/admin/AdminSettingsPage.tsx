import React, { useEffect, useState } from 'react';
import { Save, Settings } from 'lucide-react';
import { api } from '../../api/client';
import { useMarketplace } from '../../context/MarketplaceContext';

interface SettingItem {
  key: string;
  value: string;
  description?: string | null;
}

export function AdminSettingsPage() {
  const { notify } = useMarketplace();
  const [items, setItems] = useState<SettingItem[]>([]);
  const [values, setValues] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get<SettingItem[]>('/admin/settings').then((rows) => {
      setItems(rows);
      const map: Record<string, string> = {};
      rows.forEach((r) => {
        map[r.key] = r.value;
      });
      setValues(map);
    });
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/admin/settings', { settings: values });
      notify('Platform settings saved to database.', 'success');
    } catch (err: any) {
      notify(err.message || 'Could not save settings.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <div className="mb-6 border-b border-[#e4d7c3] pb-5">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-burgundy">
          <Settings className="h-3.5 w-3.5" /> System Configuration
        </span>
        <h1 className="font-display mt-1 text-3xl font-bold text-charcoal">Platform Settings</h1>
      </div>

      <form onSubmit={handleSave} className="luxury-card space-y-4 rounded-2xl p-6">
        {items.map((item) => (
          <div key={item.key} className="border-b border-ivory-200 pb-4 last:border-0">
            <label className="block text-xs font-bold uppercase tracking-wider text-charcoal">
              {item.key.replace(/_/g, ' ')}
            </label>
            {item.description && (
              <p className="mb-1.5 text-xs text-charcoal-500">{item.description}</p>
            )}
            {item.key === 'auto_approve_vendors' ? (
              <select
                value={values[item.key] || 'false'}
                onChange={(e) => setValues({ ...values, [item.key]: e.target.value })}
                className="luxury-input max-w-xs"
              >
                <option value="false">false (Require Admin Approval)</option>
                <option value="true">true (Auto-Approve New Vendors)</option>
              </select>
            ) : (
              <input
                type="text"
                value={values[item.key] || ''}
                onChange={(e) => setValues({ ...values, [item.key]: e.target.value })}
                className="luxury-input"
              />
            )}
          </div>
        ))}

        <button type="submit" disabled={saving} className="btn-primary">
          <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save Platform Settings'}
        </button>
      </form>
    </div>
  );
}
