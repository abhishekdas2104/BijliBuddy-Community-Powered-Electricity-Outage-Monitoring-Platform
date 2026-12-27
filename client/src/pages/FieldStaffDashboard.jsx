import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, MapPin, Wrench } from 'lucide-react';
import AppLayout from '../components/AppLayout';
import { PriorityBadge, StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import api, { formatDateTime, getErrorMessage, getImageUrl } from '../services/api';

export default function FieldStaffDashboard() {
  const { user } = useAuth();
  const [incidents, setIncidents] = useState([]);
  const [selected, setSelected] = useState(null);
  const [status, setStatus] = useState('Work in Progress');
  const [estimatedRestoration, setEstimatedRestoration] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function loadAssigned() {
    try {
      setLoading(true);
      const res = await api.get('/incidents/assigned/me');
      const list = res.data.incidents || [];
      setIncidents(list);
      if (list.length > 0) {
        const current = selected
          ? list.find((item) => item._id === selected._id) || list[0]
          : list[0];
        selectIncident(current);
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load assigned incidents.'));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAssigned();
  }, []);

  function selectIncident(inc) {
    setSelected(inc);
    setStatus(
      inc.status === 'Reported' || inc.status === 'Community Confirmed'
        ? 'Under Investigation'
        : inc.status
    );
    setEstimatedRestoration(inc.estimatedRestoration || '');
    setTitle('');
    setDescription('');
    setMessage('');
    setError('');
  }

  async function handlePublishUpdate(event) {
    event.preventDefault();
    if (!selected) return;
    setError('');
    setMessage('');

    if (!description.trim()) {
      setError('Please enter investigation notes or progress details.');
      return;
    }

    try {
      setSaving(true);
      await api.patch(`/incidents/${selected._id}/progress`, {
        status,
        estimatedRestoration,
        title: title.trim() || `Field update: ${status}`,
        description: description.trim()
      });
      setMessage(`Published update for ${selected.incidentId}.`);
      setTitle('');
      setDescription('');
      await loadAssigned();
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to publish field update.'));
    } finally {
      setSaving(false);
    }
  }

  const assignedPhotos = (selected?.reports || []).filter((r) => Boolean(r.photoUrl));

  return (
    <AppLayout pageTitle="Field Staff Dispatch Console">
      <div className="p-4 sm:p-6 lg:p-8 max-w-7xl space-y-6 animate-reveal">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-enterprise-border">
          <div>
            <span className="font-mono text-[11px] uppercase tracking-wider text-brand-blue">
              Field Operations • {user?.unitCode || 'Field Staff'}
            </span>
            <h1 className="text-2xl font-semibold text-brand-navy mt-0.5">
              Assigned Incidents &amp; Restoration Updates
            </h1>
            <p className="text-xs text-ink-secondary mt-0.5">
              Inspect site reports, log investigation findings, and publish estimated restoration
              updates.
            </p>
          </div>
          <div className="px-3.5 py-2 rounded-md bg-amber-soft border border-muted-amber/30 font-mono text-xs font-medium text-muted-amber w-fit">
            {incidents.filter((i) => i.status !== 'Resolved').length} active assigned jobs
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-md bg-red-soft border border-restrained-red/25 text-xs text-restrained-red">
            {error}
          </div>
        )}
        {message && (
          <div className="p-3 rounded-md bg-success-soft border border-forest-success/25 text-xs text-forest-success">
            {message}
          </div>
        )}

        {loading ? (
          <div className="surface-card p-10 text-center text-xs text-ink-secondary">
            Loading assigned work orders...
          </div>
        ) : incidents.length === 0 ? (
          <div className="surface-card p-12 text-center space-y-2.5">
            <div className="w-10 h-10 rounded-full bg-surface-stone mx-auto flex items-center justify-center">
              <Wrench className="w-5 h-5 text-ink-muted" />
            </div>
            <div className="text-sm font-semibold text-brand-navy">No assigned incidents</div>
            <p className="text-xs text-ink-secondary">
              Incidents assigned to your unit by an administrator will appear here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            {/* Left: Assigned Queue */}
            <div className="xl:col-span-5 space-y-3">
              <div className="text-xs font-semibold text-ink-secondary uppercase tracking-wider">
                Assigned Queue ({incidents.length})
              </div>
              {incidents.map((inc) => {
                const isActive = selected?._id === inc._id;
                return (
                  <button
                    key={inc._id}
                    type="button"
                    onClick={() => selectIncident(inc)}
                    className={`w-full text-left rounded-lg border p-4 space-y-2.5 transition-all duration-150 ${
                      isActive
                        ? 'border-brand-navy bg-brand-blue-tint shadow-card'
                        : 'border-enterprise-border bg-surface-main hover:bg-surface-warm hover:border-enterprise-border-strong'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <PriorityBadge priority={inc.priority} />
                      <span className="font-mono text-xs font-semibold text-brand-blue">
                        {inc.incidentId}
                      </span>
                    </div>
                    <div className="text-sm font-semibold text-brand-navy">{inc.title}</div>
                    <div className="text-xs text-ink-secondary inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-brand-blue shrink-0" />
                      <span>
                        {inc.locality} • {inc.address}
                      </span>
                    </div>
                    <div className="flex items-center justify-between pt-2.5 border-t border-enterprise-border">
                      <StatusBadge status={inc.status} />
                      <span className="font-mono text-[11px] text-ink-secondary">
                        {formatDateTime(inc.updatedAt)}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Right: Selected Work Order Form & Evidence */}
            {selected && (
              <div className="xl:col-span-7 surface-card p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-enterprise-border">
                  <div>
                    <span className="font-mono text-xs font-semibold text-brand-blue">
                      Work Order • {selected.incidentId}
                    </span>
                    <h2 className="text-lg font-semibold text-brand-navy mt-0.5">
                      {selected.title}
                    </h2>
                    <p className="text-xs text-ink-secondary mt-0.5">
                      {selected.address}, {selected.locality} ({selected.coordinates?.lat},{' '}
                      {selected.coordinates?.lng})
                    </p>
                  </div>
                  <Link
                    to={`/incidents/${selected._id}`}
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-md border border-enterprise-border text-xs font-medium text-brand-navy hover:border-brand-navy transition-colors"
                  >
                    <span>Full Timeline</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                <div className="p-4 rounded-lg bg-surface-warm border border-enterprise-border text-xs text-ink-secondary leading-relaxed">
                  <strong className="text-brand-navy block mb-1">Incident Summary</strong>
                  {selected.description}
                </div>

                {assignedPhotos.length > 0 && (
                  <div className="space-y-2.5">
                    <div className="text-xs font-semibold text-brand-navy">
                      Resident-submitted photographs ({assignedPhotos.length})
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {assignedPhotos.map((rpt) => (
                        <div
                          key={rpt._id}
                          className="border border-enterprise-border rounded-lg overflow-hidden bg-surface-warm"
                        >
                          <img
                            src={getImageUrl(rpt.photoUrl)}
                            alt={`Evidence ${rpt.reportId}`}
                            className="w-full h-36 object-cover"
                          />
                          <div className="px-3 py-1.5 text-[11px] font-mono text-ink-secondary">
                            {rpt.reportId}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <form
                  onSubmit={handlePublishUpdate}
                  className="space-y-4 pt-4 border-t border-enterprise-border text-xs"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-medium text-ink-secondary mb-1.5">
                        Update status
                      </label>
                      <select
                        value={status}
                        onChange={(e) => setStatus(e.target.value)}
                        className="w-full px-3.5 py-2 rounded-md border border-enterprise-border bg-surface-main"
                      >
                        <option value="Under Investigation">Under Investigation</option>
                        <option value="Work in Progress">Work in Progress</option>
                        <option value="Resolved">Resolved</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-medium text-ink-secondary mb-1.5">
                        Estimated restoration (Estimate)
                      </label>
                      <input
                        type="text"
                        value={estimatedRestoration}
                        onChange={(e) => setEstimatedRestoration(e.target.value)}
                        placeholder="e.g. Today, 06:00 PM (Estimate)"
                        className="w-full px-3.5 py-2 rounded-md border border-enterprise-border font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-medium text-ink-secondary mb-1.5">
                      Update heading
                    </label>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g. Transformer fuse replacement started"
                      className="w-full px-3.5 py-2 rounded-md border border-enterprise-border"
                    />
                  </div>

                  <div>
                    <label className="block font-medium text-ink-secondary mb-1.5">
                      Investigation &amp; work progress notes *
                    </label>
                    <textarea
                      rows={3}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Record inspection findings, safety isolation, or restoration confirmation..."
                      className="w-full px-3.5 py-2.5 rounded-md border border-enterprise-border"
                    />
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={saving}
                      className="px-5 py-2.5 rounded-md bg-brand-navy text-white font-medium hover:bg-brand-blue transition-colors disabled:opacity-60"
                    >
                      {saving ? 'Publishing...' : 'Publish Field Update'}
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
