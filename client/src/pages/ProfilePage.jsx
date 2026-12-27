import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import AppLayout from '../components/AppLayout';
import { useAuth } from '../context/AuthContext';
import api, { LUDHIANA_LOCALITIES, getErrorMessage } from '../services/api';

export default function ProfilePage() {
  const { user, updateUserState } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [city, setCity] = useState(user?.city || 'Ludhiana');
  const [locality, setLocality] = useState(user?.locality || 'Model Town');

  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage('');
    setError('');

    if (!name.trim() || !phone.trim() || !city.trim() || !locality.trim()) {
      setError('All profile fields are required.');
      return;
    }

    try {
      setSaving(true);
      const res = await api.put('/auth/profile', { name, phone, city, locality });
      updateUserState(res.data.user);
      setMessage('Profile updated successfully.');
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to update profile.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppLayout pageTitle="Profile & Settings">
      <div className="p-4 sm:p-6 lg:p-8 max-w-3xl space-y-6 animate-reveal">
        <div className="pb-5 border-b border-enterprise-border">
          <span className="font-mono text-[11px] uppercase tracking-wider text-brand-blue">
            Account Preferences
          </span>
          <h1 className="text-2xl font-semibold text-brand-navy mt-0.5">Profile &amp; Settings</h1>
          <p className="text-xs text-ink-secondary mt-0.5">
            Keep your locality accurate so your dashboard displays relevant neighbourhood outage
            status.
          </p>
        </div>

        {message && (
          <div className="p-3 rounded-md bg-success-soft border border-forest-success/25 text-xs text-forest-success">
            {message}
          </div>
        )}
        {error && (
          <div className="p-3 rounded-md bg-red-soft border border-restrained-red/25 text-xs text-restrained-red">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="surface-card p-6 space-y-5">
          <div className="flex items-center gap-3 pb-4 border-b border-enterprise-border">
            <div className="w-11 h-11 rounded-lg bg-brand-blue-soft border border-brand-blue/20 flex items-center justify-center font-mono text-sm font-semibold text-brand-navy">
              {user?.name?.slice(0, 2).toUpperCase() || 'BB'}
            </div>
            <div>
              <div className="text-sm font-semibold text-brand-navy">{user?.name}</div>
              <div className="inline-flex items-center gap-1.5 text-xs text-ink-secondary">
                <ShieldCheck className="w-3.5 h-3.5 text-forest-success" />
                <span>Role: {user?.role}</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label
                htmlFor="profile-name"
                className="block font-medium text-ink-secondary mb-1.5"
              >
                Full name
              </label>
              <input
                id="profile-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2 rounded-md border border-enterprise-border focus:outline-none focus:border-brand-blue"
              />
            </div>

            <div>
              <label
                htmlFor="profile-email"
                className="block font-medium text-ink-secondary mb-1.5"
              >
                Email address
              </label>
              <input
                id="profile-email"
                type="email"
                value={user?.email || ''}
                disabled
                className="w-full px-3.5 py-2 rounded-md border border-enterprise-border bg-surface-warm text-ink-secondary"
              />
            </div>

            <div>
              <label
                htmlFor="profile-phone"
                className="block font-medium text-ink-secondary mb-1.5"
              >
                Phone number
              </label>
              <input
                id="profile-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3.5 py-2 rounded-md border border-enterprise-border focus:outline-none focus:border-brand-blue"
              />
            </div>

            <div>
              <label
                htmlFor="profile-role"
                className="block font-medium text-ink-secondary mb-1.5"
              >
                Account role
              </label>
              <input
                id="profile-role"
                type="text"
                value={user?.role || ''}
                disabled
                className="w-full px-3.5 py-2 rounded-md border border-enterprise-border bg-surface-warm text-ink-secondary font-mono"
              />
            </div>

            <div>
              <label
                htmlFor="profile-city"
                className="block font-medium text-ink-secondary mb-1.5"
              >
                City
              </label>
              <input
                id="profile-city"
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3.5 py-2 rounded-md border border-enterprise-border focus:outline-none focus:border-brand-blue"
              />
            </div>

            <div>
              <label
                htmlFor="profile-locality"
                className="block font-medium text-ink-secondary mb-1.5"
              >
                Locality
              </label>
              <select
                id="profile-locality"
                value={locality}
                onChange={(e) => setLocality(e.target.value)}
                className="w-full px-3.5 py-2 rounded-md border border-enterprise-border bg-surface-main focus:outline-none focus:border-brand-blue"
              >
                {LUDHIANA_LOCALITIES.map((loc) => (
                  <option key={loc.name} value={loc.name}>
                    {loc.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="pt-3 border-t border-enterprise-border flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-md bg-brand-navy text-white text-xs font-medium hover:bg-brand-blue transition-colors disabled:opacity-60"
            >
              {saving ? 'Saving changes...' : 'Save Profile'}
            </button>
          </div>
        </form>
      </div>
    </AppLayout>
  );
}
