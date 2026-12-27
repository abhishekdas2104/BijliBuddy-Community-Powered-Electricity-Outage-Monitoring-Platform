import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, Clock, MapPin, ShieldCheck, ThumbsUp } from 'lucide-react';
import AppLayout from '../components/AppLayout';
import OutageMap from '../components/OutageMap';
import { PriorityBadge, StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import api, {
  INCIDENT_STATUSES,
  formatDateTime,
  getErrorMessage,
  getImageUrl
} from '../services/api';

function getRoleAccent(role) {
  if (role === 'Administrator') return 'bg-brand-navy text-white';
  if (role === 'Field Staff') return 'bg-muted-amber text-white';
  return 'bg-brand-blue-tint text-brand-blue border border-brand-blue/25';
}

export default function IncidentDetailsPage() {
  const { id } = useParams();
  const { user } = useAuth();

  const [incident, setIncident] = useState(null);
  const [updates, setUpdates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMessage, setActionMessage] = useState('');

  async function loadIncident() {
    try {
      setLoading(true);
      const res = await api.get(`/incidents/${id}`);
      setIncident(res.data.incident);
      setUpdates(res.data.updates || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load incident details.'));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadIncident();
  }, [id]);

  async function handleToggleConfirmation() {
    if (!user || !incident) return;
    try {
      setActionMessage('');
      const hasConfirmed = (incident.confirmations || []).includes(user.id);
      if (hasConfirmed) {
        await api.delete(`/incidents/${incident._id}/confirm`);
        setActionMessage('Your confirmation has been removed.');
      } else {
        await api.post(`/incidents/${incident._id}/confirm`);
        setActionMessage('Thank you! Your confirmation was recorded.');
      }
      await loadIncident();
    } catch (err) {
      setActionMessage(getErrorMessage(err, 'Unable to update confirmation.'));
    }
  }

  const hasConfirmed = Boolean(
    user && incident && (incident.confirmations || []).includes(user.id)
  );
  const currentStageIdx = incident ? INCIDENT_STATUSES.indexOf(incident.status) : 0;
  const photos = (incident?.reports || []).filter((r) => Boolean(r.photoUrl));

  const body = loading ? (
    <div className="p-10 text-center text-xs text-ink-secondary">Loading incident details...</div>
  ) : error || !incident ? (
    <div className="p-6 max-w-3xl mx-auto">
      <div className="p-4 rounded-md bg-red-soft border border-restrained-red/25 text-xs text-restrained-red">
        {error || 'Incident not found.'}
      </div>
    </div>
  ) : (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto space-y-6 animate-reveal">
      {/* Header Card */}
      <section className="surface-card p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-semibold text-brand-blue bg-brand-blue-tint px-2.5 py-0.5 rounded">
              {incident.incidentId}
            </span>
            <StatusBadge status={incident.status} />
            <PriorityBadge priority={incident.priority} />
            <span className="inline-flex items-center gap-1 text-xs text-ink-secondary">
              <ShieldCheck className="w-3.5 h-3.5 text-forest-success" />
              {incident.isVerified ? 'Administrator Reviewed' : 'Community Reported'}
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-semibold text-brand-navy">{incident.title}</h1>
          <p className="text-xs text-ink-secondary inline-flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-brand-blue" />
            <span>
              {incident.address}, {incident.locality}, {incident.city} • Reported{' '}
              {formatDateTime(incident.createdAt)}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {user && incident.status !== 'Resolved' && (
            <button
              type="button"
              onClick={handleToggleConfirmation}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-md text-xs font-medium border transition-colors ${
                hasConfirmed
                  ? 'bg-success-soft border-forest-success/35 text-forest-success'
                  : 'bg-brand-navy border-brand-navy text-white hover:bg-brand-blue'
              }`}
            >
              <ThumbsUp className="w-3.5 h-3.5" />
              <span>
                {hasConfirmed
                  ? `Confirmed (${incident.confirmations?.length || 0}) • Remove`
                  : `I am also experiencing this issue (${incident.confirmations?.length || 0})`}
              </span>
            </button>
          )}
          <Link
            to="/map"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-md border border-enterprise-border bg-surface-main text-xs font-medium text-brand-navy hover:border-brand-navy transition-colors"
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>Back to Map</span>
          </Link>
        </div>
      </section>

      {actionMessage && (
        <div className="p-3 rounded-md bg-brand-blue-soft border border-brand-blue/25 text-xs text-brand-navy">
          {actionMessage}
        </div>
      )}

      {/* Telemetry Summary Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
        <div className="surface-card p-4">
          <span className="text-ink-secondary block">Issue category</span>
          <span className="font-semibold text-brand-navy mt-1 block">{incident.category}</span>
        </div>
        <div className="surface-card p-4">
          <span className="text-ink-secondary block">Community confirmations</span>
          <span className="font-mono font-semibold text-brand-blue mt-1 block">
            {incident.confirmations?.length || 0} residents ({incident.reports?.length || 0} reports)
          </span>
        </div>
        <div className="surface-card p-4">
          <span className="text-ink-secondary block">Estimated restoration</span>
          <span className="font-mono font-medium text-forest-success mt-1 block">
            {incident.estimatedRestoration || 'Not yet estimated'}
          </span>
        </div>
        <div className="surface-card p-4">
          <span className="text-ink-secondary block">Assigned field staff</span>
          <span className="font-semibold text-brand-navy mt-1 block">
            {incident.assignedStaff
              ? `${incident.assignedStaff.name} (${incident.assignedStaff.unitCode || 'Field'})`
              : 'Not yet assigned'}
          </span>
        </div>
      </section>

      {/* 5-Stage Progress Stepper */}
      <section className="surface-card p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-brand-navy">Incident Progression</h2>
          <span className="font-mono text-xs text-ink-secondary">
            Stage {currentStageIdx + 1} of {INCIDENT_STATUSES.length}
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          {INCIDENT_STATUSES.map((st, idx) => {
            const done = idx < currentStageIdx || incident.status === 'Resolved';
            const active = idx === currentStageIdx && incident.status !== 'Resolved';
            return (
              <div
                key={st}
                className={`p-3 rounded-lg border text-xs transition-colors ${
                  done
                    ? 'bg-success-soft border-forest-success/30 text-forest-success'
                    : active
                      ? 'bg-amber-soft border-muted-amber/35 text-muted-amber'
                      : 'bg-surface-warm border-enterprise-border text-ink-secondary'
                }`}
              >
                <div className="font-mono text-[11px]">0{idx + 1}</div>
                <div className="font-semibold text-ink-primary mt-0.5">{st}</div>
              </div>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left: Description, Vertical Timeline, Photos */}
        <div className="xl:col-span-7 space-y-6">
          <section className="surface-card p-5 space-y-2">
            <h2 className="text-sm font-semibold text-brand-navy">Incident Description</h2>
            <p className="text-xs text-ink-secondary leading-relaxed">{incident.description}</p>
          </section>

          {/* Beautiful Vertical Progress Timeline */}
          <section className="surface-card p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-enterprise-border">
              <h2 className="text-sm font-semibold text-brand-navy">
                Incident Progress Timeline
              </h2>
              <span className="font-mono text-[11px] text-ink-secondary">
                {updates.length} recorded updates
              </span>
            </div>

            {updates.length === 0 ? (
              <p className="text-xs text-ink-secondary">No updates logged yet.</p>
            ) : (
              <div className="relative pl-6 space-y-4">
                <div
                  className="absolute left-2.5 top-2 bottom-2 w-px bg-enterprise-border-strong"
                  aria-hidden="true"
                />
                {updates.map((upd) => (
                  <article
                    key={upd._id}
                    className="relative p-4 rounded-lg bg-surface-warm border border-enterprise-border space-y-1.5"
                  >
                    <span
                      className="absolute -left-[22px] top-4 w-3 h-3 rounded-full bg-surface-main border-2 border-brand-blue"
                      aria-hidden="true"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-brand-navy">{upd.title}</span>
                      <span className="font-mono text-[11px] text-ink-secondary inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {formatDateTime(upd.createdAt)}
                      </span>
                    </div>
                    <p className="text-xs text-ink-secondary leading-relaxed">{upd.description}</p>
                    <div className="pt-1 flex items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-medium ${getRoleAccent(
                          upd.authorRole
                        )}`}
                      >
                        {upd.authorRole}
                      </span>
                      <span className="text-[11px] font-medium text-ink-primary">
                        {upd.authorName}
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Uploaded Evidence Photos */}
          <section className="surface-card p-5 space-y-3">
            <h2 className="text-sm font-semibold text-brand-navy">
              Submitted Photographs ({photos.length})
            </h2>
            {photos.length === 0 ? (
              <p className="text-xs text-ink-secondary">
                No photographs were attached to reports in this incident.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {photos.map((rpt) => (
                  <div
                    key={rpt._id}
                    className="border border-enterprise-border rounded-lg overflow-hidden bg-surface-warm"
                  >
                    <img
                      src={getImageUrl(rpt.photoUrl)}
                      alt={`Evidence from ${rpt.reportId}`}
                      className="w-full h-44 object-cover"
                    />
                    <div className="p-2.5 text-[11px] text-ink-secondary flex justify-between">
                      <span className="font-mono font-medium text-brand-blue">
                        {rpt.reportId}
                      </span>
                      <span>{rpt.submittedBy?.name || 'Resident'}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right: Location Map & Advisory */}
        <div className="xl:col-span-5 space-y-5">
          <section className="surface-card p-3.5 space-y-3">
            <div className="flex items-center justify-between text-xs px-1">
              <span className="font-semibold text-brand-navy">Incident Location Map</span>
              <span className="font-mono text-[11px] text-ink-secondary">
                {incident.coordinates?.lat}, {incident.coordinates?.lng}
              </span>
            </div>
            <OutageMap
              incidents={[incident]}
              center={[incident.coordinates?.lat || 30.89, incident.coordinates?.lng || 75.83]}
              zoom={14}
              selectedIncidentId={incident._id}
              heightClass="h-72"
            />
          </section>

          <section className="p-5 rounded-lg bg-brand-blue-tint border border-brand-blue/15 space-y-2 text-xs">
            <div className="flex items-center gap-2 font-semibold text-brand-navy">
              <CheckCircle2 className="w-4 h-4 text-brand-blue" />
              <span>Estimate &amp; Verification Notice</span>
            </div>
            <p className="text-ink-secondary leading-relaxed">
              Community confirmations indicate how many residents reported experiencing this same
              issue. All restoration times are estimates provided by field staff or administrators
              and are not guaranteed electricity utility schedules.
            </p>
          </section>
        </div>
      </div>
    </div>
  );

  if (user) {
    return <AppLayout pageTitle="Incident Details">{body}</AppLayout>;
  }

  return (
    <div className="min-h-screen bg-surface-warm text-ink-primary">
      <header className="h-16 bg-surface-main border-b border-enterprise-border px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30">
        <Link to="/" className="flex items-center gap-2.5">
          <img
            src="/images/bijlibuddy-logo.png"
            alt="BijliBuddy"
            className="w-9 h-9 object-contain rounded-md border border-enterprise-border bg-surface-warm p-0.5"
          />
          <span className="text-sm font-semibold text-brand-navy">BijliBuddy</span>
        </Link>
        <Link
          to="/login"
          className="px-4 py-2 rounded-md bg-brand-navy text-white text-xs font-medium hover:bg-brand-blue transition-colors"
        >
          Login to Confirm
        </Link>
      </header>
      {body}
    </div>
  );
}
