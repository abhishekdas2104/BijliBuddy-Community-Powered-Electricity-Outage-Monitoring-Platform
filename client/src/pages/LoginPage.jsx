import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../services/api';
import { getHomePathForRole } from '../components/ProtectedRoute';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.');
      return;
    }

    try {
      setSubmitting(true);
      const loggedInUser = await login(email.trim(), password);
      navigate(getHomePathForRole(loggedInUser.role), { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Login failed. Please check your credentials.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-surface-main">
      {/* Left: Auth Form */}
      <div className="lg:col-span-6 flex flex-col justify-center px-6 py-10 sm:px-12 lg:px-16">
        <div className="max-w-md w-full mx-auto space-y-6">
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
              <span className="text-[11px] text-ink-secondary">
                Know the outage. Track the issue.
              </span>
            </div>
          </Link>

          <div>
            <h1 className="text-2xl font-semibold text-brand-navy">Sign in to your account</h1>
            <p className="text-xs text-ink-secondary mt-1">
              Access your resident locality monitor, field dispatch console, or admin control
              centre.
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-md bg-red-soft border border-restrained-red/25 text-xs text-restrained-red">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="email" className="block text-xs font-medium text-ink-secondary mb-1.5">
                Email address
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full px-3.5 py-2.5 rounded-md border border-enterprise-border bg-surface-main text-sm text-ink-primary focus:outline-none focus:border-brand-blue"
              />
            </div>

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
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full px-3.5 py-2.5 rounded-md border border-enterprise-border bg-surface-main text-sm text-ink-primary focus:outline-none focus:border-brand-blue"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-md bg-brand-navy text-white text-sm font-medium shadow-subtle hover:bg-brand-blue transition-colors disabled:opacity-60 inline-flex items-center justify-center gap-2"
            >
              <span>{submitting ? 'Signing in...' : 'Sign In'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <p className="text-xs text-center text-ink-secondary">
            New resident in the locality?{' '}
            <Link to="/register" className="text-brand-blue font-semibold hover:underline">
              Create a resident account
            </Link>
          </p>
        </div>
      </div>

      {/* Right: Visual Infrastructure Showcase */}
      <div className="hidden lg:flex lg:col-span-6 bg-brand-blue-soft border-l border-enterprise-border p-12 flex-col justify-between">
        <div className="inline-flex items-center gap-2 self-start px-3 py-1 rounded-full bg-surface-main border border-enterprise-border text-xs text-brand-navy">
          <ShieldCheck className="w-3.5 h-3.5 text-forest-success" />
          <span>Role-based access • Community transparency</span>
        </div>

        <div className="space-y-5 max-w-lg mx-auto">
          <div className="rounded-xl overflow-hidden border border-enterprise-border shadow-card bg-surface-main p-2">
            <img
              src="/images/indian-neighbourhood.jpg"
              alt="Residential neighbourhood monitored by BijliBuddy"
              className="w-full h-72 object-cover rounded-lg"
            />
          </div>
          <div className="space-y-2">
            <h2 className="text-lg font-semibold text-brand-navy">
              Clear outage status across every block
            </h2>
            <p className="text-xs text-ink-secondary leading-relaxed">
              Residents report issues and confirm neighbourhood outages, while administrators and
              field staff publish transparent investigation updates and restoration estimates.
            </p>
          </div>
        </div>

        <div className="text-[11px] text-ink-secondary">
          Emergency helpline: 112 • Electricity fault helpline: 1912
        </div>
      </div>
    </div>
  );
}
