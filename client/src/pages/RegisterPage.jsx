import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { LUDHIANA_LOCALITIES, getErrorMessage } from '../services/api';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    city: 'Ludhiana',
    locality: 'Model Town',
    password: '',
    confirmPassword: ''
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    if (
      !formData.name.trim() ||
      !formData.email.trim() ||
      !formData.phone.trim() ||
      !formData.city.trim() ||
      !formData.locality.trim() ||
      !formData.password ||
      !formData.confirmPassword
    ) {
      setError('All registration fields are required.');
      return;
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Password and confirm password do not match.');
      return;
    }

    try {
      setSubmitting(true);
      await register(formData);
      navigate('/resident', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Registration failed.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-surface-main">
      {/* Left: Registration Form */}
      <div className="lg:col-span-7 flex flex-col justify-center px-6 py-10 sm:px-12 lg:px-16">
        <div className="max-w-lg w-full mx-auto space-y-6">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <img
              src="/images/bijlibuddy-logo.png"
              alt="BijliBuddy"
              className="w-9 h-9 object-contain rounded-md border border-enterprise-border bg-surface-warm p-0.5"
            />
            <div>
              <span className="text-sm font-semibold text-brand-navy block leading-none">
                BijliBuddy
              </span>
              <span className="text-[11px] text-ink-secondary">Resident Registration</span>
            </div>
          </Link>

          <div>
            <h1 className="text-2xl font-semibold text-brand-navy">Create your resident account</h1>
            <p className="text-xs text-ink-secondary mt-1">
              Register with your locality to report outages, confirm neighbourhood incidents, and
              receive real-time restoration alerts.
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-md bg-red-soft border border-restrained-red/25 text-xs text-restrained-red">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="name"
                  className="block text-xs font-medium text-ink-secondary mb-1.5"
                >
                  Full name
                </label>
                <input
                  id="name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="e.g. Harpreet Singh"
                  className="w-full px-3.5 py-2 rounded-md border border-enterprise-border text-sm focus:outline-none focus:border-brand-blue"
                />
              </div>

              <div>
                <label
                  htmlFor="phone"
                  className="block text-xs font-medium text-ink-secondary mb-1.5"
                >
                  Phone number
                </label>
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="e.g. 9876543210"
                  className="w-full px-3.5 py-2 rounded-md border border-enterprise-border text-sm focus:outline-none focus:border-brand-blue"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="email"
                className="block text-xs font-medium text-ink-secondary mb-1.5"
              >
                Email address
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="name@example.com"
                className="w-full px-3.5 py-2 rounded-md border border-enterprise-border text-sm focus:outline-none focus:border-brand-blue"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="city"
                  className="block text-xs font-medium text-ink-secondary mb-1.5"
                >
                  City
                </label>
                <input
                  id="city"
                  name="city"
                  type="text"
                  value={formData.city}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2 rounded-md border border-enterprise-border text-sm focus:outline-none focus:border-brand-blue"
                />
              </div>

              <div>
                <label
                  htmlFor="locality"
                  className="block text-xs font-medium text-ink-secondary mb-1.5"
                >
                  Locality
                </label>
                <select
                  id="locality"
                  name="locality"
                  value={formData.locality}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2 rounded-md border border-enterprise-border text-sm bg-surface-main focus:outline-none focus:border-brand-blue"
                >
                  {LUDHIANA_LOCALITIES.map((loc) => (
                    <option key={loc.name} value={loc.name}>
                      {loc.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="password"
                  className="block text-xs font-medium text-ink-secondary mb-1.5"
                >
                  Password
                </label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Minimum 6 characters"
                  className="w-full px-3.5 py-2 rounded-md border border-enterprise-border text-sm focus:outline-none focus:border-brand-blue"
                />
              </div>

              <div>
                <label
                  htmlFor="confirmPassword"
                  className="block text-xs font-medium text-ink-secondary mb-1.5"
                >
                  Confirm password
                </label>
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  placeholder="Re-enter password"
                  className="w-full px-3.5 py-2 rounded-md border border-enterprise-border text-sm focus:outline-none focus:border-brand-blue"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-md bg-brand-navy text-white text-sm font-medium shadow-subtle hover:bg-brand-blue transition-colors disabled:opacity-60 inline-flex items-center justify-center gap-2"
            >
              <span>{submitting ? 'Creating account...' : 'Create Resident Account'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <p className="text-xs text-center text-ink-secondary">
            Already registered?{' '}
            <Link to="/login" className="text-brand-blue font-semibold hover:underline">
              Sign in here
            </Link>
          </p>
        </div>
      </div>

      {/* Right: Context Panel */}
      <div className="hidden lg:flex lg:col-span-5 bg-surface-warm border-l border-enterprise-border p-12 flex-col justify-between">
        <div className="rounded-xl overflow-hidden border border-enterprise-border shadow-card bg-surface-main p-2">
          <img
            src="/images/substation-feeder.jpg"
            alt="Electricity substation and feeder infrastructure"
            className="w-full h-64 object-cover rounded-lg"
          />
        </div>

        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-brand-navy">
            What you can do as a BijliBuddy resident
          </h2>
          <ul className="space-y-2.5 text-xs text-ink-secondary">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-forest-success shrink-0 mt-0.5" />
              <span>Check whether an outage affects only your home or your whole locality.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-forest-success shrink-0 mt-0.5" />
              <span>Submit map-pinned reports with optional transformer or pole photographs.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-forest-success shrink-0 mt-0.5" />
              <span>Receive live updates when field teams investigate or estimate restoration.</span>
            </li>
          </ul>
        </div>

        <div className="text-[11px] text-ink-secondary">
          Public registration creates a Resident account. Staff and Administrator roles are
          provisioned separately.
        </div>
      </div>
    </div>
  );
}
