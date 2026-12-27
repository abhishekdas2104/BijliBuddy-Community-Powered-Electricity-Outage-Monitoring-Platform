import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Clock,
  Map,
  PlusCircle,
  ThumbsUp
} from 'lucide-react';
import AppLayout from '../components/AppLayout';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import api, { formatDateTime, getErrorMessage } from '../services/api';

function getLocalityStatusSummary(localityIncidents) {
  const active = localityIncidents.filter((inc) => inc.status !== 'Resolved');

  if (active.length === 0) {
    return {
      label: 'No active community-reported outage',
      accent: 'border-l-4 border-l-forest-success',
      pill: 'bg-success-soft text-forest-success border-forest-success/25',
      description: 'No open resident outage reports are currently active for your locality.',
      latestIncident: localityIncidents[0] || null
    };
  }

  const primary = active[0];
  if (primary.status === 'Work in Progress' && primary.estimatedRestoration) {
    return {
      label: 'Restoration update received',
      accent: 'border-l-4 border-l-muted-amber',
      pill: 'bg-amber-soft text-muted-amber border-muted-amber/30',
      description: `${primary.incidentId}: ${primary.title}. Estimated restoration: ${primary.estimatedRestoration}.`,
      latestIncident: primary
    };
  }

  if (primary.status === 'Under Investigation' || primary.status === 'Work in Progress') {
    return {
      label: 'Issue under investigation',
      accent: 'border-l-4 border-l-muted-amber',
      pill: 'bg-amber-soft text-muted-amber border-muted-amber/30',
      description: `${primary.incidentId}: ${primary.title} is currently being investigated.`,
      latestIncident: primary
    };
  }

  return {
    label: 'Active reported outage',
    accent: 'border-l-4 border-l-restrained-red',
    pill: 'bg-red-soft text-restrained-red border-restrained-red/25',
    description: `${primary.incidentId}: ${primary.title} (${primary.confirmations?.length || 0} community confirmations).`,
    latestIncident: primary
  };
}

export default function ResidentDashboard() {
  const { user } = useAuth();
  const [incidents, setIncidents] = useState([]);
  const [myReports, setMyReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadDashboard() {
      try {
        setLoading(true);
        const [incRes, rptRes] = await Promise.all([
          api.get('/incidents'),
          api.get('/reports/my')
        ]);
        setIncidents(incRes.data.incidents || []);
        setMyReports(rptRes.data.reports || []);
      } catch (err) {
        setError(getErrorMessage(err, 'Unable to load dashboard data.'));
      } finally {
        setLoading(false);
      }
    }
    loadDashboard();
  }, []);

  const localityIncidents = incidents.filter(
    (inc) => inc.locality.toLowerCase() === (user?.locality || '').toLowerCase()
  );
  const activeNearby = incidents.filter((inc) => inc.status !== 'Resolved');
  const resolvedReportsCount = myReports.filter(
    (rpt) => rpt.incident && rpt.incident.status === 'Resolved'
  ).length;
  const confirmationsCount = incidents.filter((inc) =>
    (inc.confirmations || []).some((id) => id === user?.id)
  ).length;

  const statusInfo = getLocalityStatusSummary(localityIncidents);

  return (
    <AppLayout pageTitle="Resident Overview">
      <div className="p-4 sm:p-6 lg:p-8 max-w-6xl space-y-6 animate-reveal">
        {/* Welcome Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="font-mono text-[11px] uppercase tracking-wider text-brand-blue">
              Welcome back, {user?.name}
            </span>
            <h1 className="text-2xl font-semibold text-brand-navy mt-0.5">
              {user?.locality}, {user?.city}
            </h1>
            <p className="text-xs text-ink-secondary mt-0.5">
              Community-reported power status and active incidents across nearby localities.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/report"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-brand-navy text-white text-xs font-medium shadow-subtle hover:bg-brand-blue transition-colors"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>Report a New Issue</span>
            </Link>
            <Link
              to="/map"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-enterprise-border bg-surface-main text-xs font-medium text-brand-navy hover:border-brand-navy transition-colors"
            >
              <Map className="w-3.5 h-3.5" />
              <span>View Live Map</span>
            </Link>
            <Link
              to="/my-reports"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-enterprise-border bg-surface-main text-xs font-medium text-ink-primary hover:bg-surface-stone transition-colors"
            >
              <ClipboardList className="w-3.5 h-3.5" />
              <span>View My Reports</span>
            </Link>
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-md bg-red-soft border border-restrained-red/25 text-xs text-restrained-red">
            {error}
          </div>
        )}

        {/* Current Locality Status Feature Card */}
        <section
          className={`surface-card overflow-hidden grid grid-cols-1 lg:grid-cols-12 ${statusInfo.accent}`}
        >
          <div className="lg:col-span-8 p-5 sm:p-6 flex flex-col justify-between gap-4">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <span
                  className={`inline-flex items-center px-2.5 py-1 rounded-md border font-mono text-xs font-medium ${statusInfo.pill}`}
                >
                  {statusInfo.label}
                </span>
                <span className="inline-flex items-center gap-1 font-mono text-xs text-ink-secondary">
                  <Clock className="w-3.5 h-3.5" />
                  Last updated:{' '}
                  {statusInfo.latestIncident
                    ? formatDateTime(statusInfo.latestIncident.updatedAt)
                    : 'Just now'}
                </span>
              </div>

              <p className="text-sm font-medium text-ink-primary leading-relaxed">
                {statusInfo.description}
              </p>
              <p className="text-[11px] text-ink-secondary">
                Based on community reports and platform staff updates, not official electricity
                meter telemetry.
              </p>
            </div>

            {statusInfo.latestIncident && (
              <div>
                <Link
                  to={`/incidents/${statusInfo.latestIncident._id}`}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-brand-navy text-white text-xs font-medium hover:bg-brand-blue transition-colors"
                >
                  <span>Inspect {statusInfo.latestIncident.incidentId}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            )}
          </div>

          <div className="hidden lg:block lg:col-span-4 relative border-l border-enterprise-border">
            <img
              src="/images/indian-neighbourhood.jpg"
              alt="Locality monitoring view"
              className="w-full h-full object-cover max-h-48"
            />
          </div>
        </section>

        {/* Refined Metric Cards */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="surface-card surface-card-interactive p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs text-ink-secondary">Active nearby incidents</span>
              <span className="w-7 h-7 rounded-md bg-red-soft flex items-center justify-center">
                <Activity className="w-3.5 h-3.5 text-restrained-red" />
              </span>
            </div>
            <div className="text-2xl font-semibold text-ink-primary tabular-nums">
              {loading ? '—' : activeNearby.length}
            </div>
          </div>

          <div className="surface-card surface-card-interactive p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs text-ink-secondary">My submitted reports</span>
              <span className="w-7 h-7 rounded-md bg-brand-blue-tint flex items-center justify-center">
                <ClipboardList className="w-3.5 h-3.5 text-brand-blue" />
              </span>
            </div>
            <div className="text-2xl font-semibold text-ink-primary tabular-nums">
              {loading ? '—' : myReports.length}
            </div>
          </div>

          <div className="surface-card surface-card-interactive p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs text-ink-secondary">Resolved reports</span>
              <span className="w-7 h-7 rounded-md bg-success-soft flex items-center justify-center">
                <CheckCircle2 className="w-3.5 h-3.5 text-forest-success" />
              </span>
            </div>
            <div className="text-2xl font-semibold text-ink-primary tabular-nums">
              {loading ? '—' : resolvedReportsCount}
            </div>
          </div>

          <div className="surface-card surface-card-interactive p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs text-ink-secondary">Community confirmations</span>
              <span className="w-7 h-7 rounded-md bg-surface-stone flex items-center justify-center">
                <ThumbsUp className="w-3.5 h-3.5 text-brand-navy" />
              </span>
            </div>
            <div className="text-2xl font-semibold text-ink-primary tabular-nums">
              {loading ? '—' : confirmationsCount}
            </div>
          </div>
        </section>

        {/* Recent Incidents Table */}
        <section className="surface-card overflow-hidden">
          <div className="px-5 py-3.5 bg-brand-blue-tint border-b border-enterprise-border flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-brand-navy">
                Recent community incidents
              </h2>
              <p className="text-[11px] text-ink-secondary mt-0.5">
                Live incident records across monitored localities
              </p>
            </div>
            <Link
              to="/map"
              className="text-xs font-semibold text-brand-blue hover:text-brand-navy transition-colors"
            >
              Explore all on map →
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-surface-warm border-b border-enterprise-border">
                <tr>
                  <th className="px-5 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                    Incident ID
                  </th>
                  <th className="px-5 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                    Locality
                  </th>
                  <th className="px-5 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                    Issue category
                  </th>
                  <th className="px-5 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                    Confirmations
                  </th>
                  <th className="px-5 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                    Status
                  </th>
                  <th className="px-5 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                    Reported
                  </th>
                  <th className="px-5 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-ink-secondary text-right">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-enterprise-border text-xs">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-8 text-center text-ink-secondary">
                      Loading incidents...
                    </td>
                  </tr>
                ) : incidents.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-8 text-center text-ink-secondary">
                      No incidents found.
                    </td>
                  </tr>
                ) : (
                  incidents.slice(0, 8).map((inc) => (
                    <tr key={inc._id} className="hover:bg-surface-warm transition-colors">
                      <td className="px-5 py-3.5 font-mono font-medium text-brand-blue">
                        {inc.incidentId}
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-ink-primary">{inc.locality}</td>
                      <td className="px-5 py-3.5 text-ink-secondary">{inc.category}</td>
                      <td className="px-5 py-3.5 font-mono font-medium">
                        {inc.confirmations?.length || 0}
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge status={inc.status} />
                      </td>
                      <td className="px-5 py-3.5 text-ink-secondary">
                        {formatDateTime(inc.createdAt)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Link
                          to={`/incidents/${inc._id}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-enterprise-border bg-surface-main text-xs font-medium text-brand-navy hover:border-brand-navy transition-colors"
                        >
                          <span>View details</span>
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </AppLayout>
  );
}
