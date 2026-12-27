import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, MapPin, Search, ThumbsUp } from 'lucide-react';
import AppLayout from '../components/AppLayout';
import OutageMap from '../components/OutageMap';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import api, {
  ISSUE_CATEGORIES,
  LUDHIANA_LOCALITIES,
  formatDateTime,
  getErrorMessage
} from '../services/api';

export default function LiveOutageMap() {
  const { user } = useAuth();
  const [incidents, setIncidents] = useState([]);
  const [selectedIncident, setSelectedIncident] = useState(null);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [statusFilter, setStatusFilter] = useState('active');
  const [localityFilter, setLocalityFilter] = useState('all');
  const [mapCenter, setMapCenter] = useState([30.892, 75.833]);
  const [loading, setLoading] = useState(true);
  const [actionMsg, setActionMsg] = useState('');
  const [error, setError] = useState('');

  async function loadIncidents() {
    try {
      setLoading(true);
      const res = await api.get('/incidents');
      const list = res.data.incidents || [];
      setIncidents(list);
      if (list.length > 0 && !selectedIncident) {
        setSelectedIncident(list[0]);
      } else if (selectedIncident) {
        const updated = list.find((item) => item._id === selectedIncident._id);
        if (updated) setSelectedIncident(updated);
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load outage map data.'));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadIncidents();
  }, []);

  function handleLocalityJump(locName) {
    setLocalityFilter(locName);
    if (locName === 'all') {
      setMapCenter([30.892, 75.833]);
      return;
    }
    const found = LUDHIANA_LOCALITIES.find((l) => l.name === locName);
    if (found) {
      setMapCenter([found.lat, found.lng]);
    }
  }

  async function handleConfirm(incident) {
    if (!user) {
      setActionMsg('Please log in to confirm an incident.');
      return;
    }
    try {
      setActionMsg('');
      const hasConfirmed = (incident.confirmations || []).includes(user.id);
      if (hasConfirmed) {
        await api.delete(`/incidents/${incident._id}/confirm`);
        setActionMsg('Your confirmation was removed.');
      } else {
        await api.post(`/incidents/${incident._id}/confirm`);
        setActionMsg('Confirmation recorded.');
      }
      await loadIncidents();
    } catch (err) {
      setActionMsg(getErrorMessage(err, 'Could not update confirmation.'));
    }
  }

  const filteredIncidents = incidents.filter((inc) => {
    if (statusFilter === 'active' && inc.status === 'Resolved') return false;
    if (statusFilter === 'resolved' && inc.status !== 'Resolved') return false;
    if (category !== 'all' && inc.category !== category) return false;
    if (localityFilter !== 'all' && inc.locality !== localityFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      const haystack =
        `${inc.incidentId} ${inc.locality} ${inc.address} ${inc.category} ${inc.title}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });

  useEffect(() => {
    if (
      selectedIncident &&
      !filteredIncidents.some((item) => item._id === selectedIncident._id)
    ) {
      setSelectedIncident(filteredIncidents[0] || null);
    } else if (!selectedIncident && filteredIncidents.length > 0) {
      setSelectedIncident(filteredIncidents[0]);
    }
  }, [statusFilter, category, localityFilter, search, incidents]);

  const activeCount = incidents.filter((i) => i.status !== 'Resolved').length;
  const resolvedCount = incidents.filter((i) => i.status === 'Resolved').length;

  const content = (
    <div className="flex flex-col min-h-[calc(100vh-4rem)] bg-surface-warm">
      {/* Refined Filter Toolbar */}
      <div className="bg-surface-main border-b border-enterprise-border px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-ink-secondary absolute left-3 top-2.5 pointer-events-none" />
            <input
              id="map-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search locality, ID, street..."
              className="w-full pl-9 pr-3 py-2 rounded-md bg-surface-warm border border-enterprise-border text-xs text-ink-primary focus:outline-none focus:border-brand-blue"
            />
          </div>

          <select
            aria-label="Filter by locality"
            value={localityFilter}
            onChange={(e) => handleLocalityJump(e.target.value)}
            className="px-3 py-2 rounded-md bg-surface-main border border-enterprise-border text-xs text-ink-primary focus:outline-none focus:border-brand-blue"
          >
            <option value="all">All localities</option>
            {LUDHIANA_LOCALITIES.map((loc) => (
              <option key={loc.name} value={loc.name}>
                {loc.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by issue category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-3 py-2 rounded-md bg-surface-main border border-enterprise-border text-xs text-ink-primary focus:outline-none focus:border-brand-blue"
          >
            <option value="all">All categories</option>
            {ISSUE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <div className="inline-flex rounded-md border border-enterprise-border bg-surface-warm p-0.5">
            <button
              type="button"
              onClick={() => setStatusFilter('active')}
              className={`px-3 py-1.5 rounded font-mono text-xs transition-colors ${
                statusFilter === 'active'
                  ? 'bg-surface-main text-brand-navy font-semibold shadow-subtle'
                  : 'text-ink-secondary hover:text-ink-primary'
              }`}
            >
              Active ({activeCount})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('resolved')}
              className={`px-3 py-1.5 rounded font-mono text-xs transition-colors ${
                statusFilter === 'resolved'
                  ? 'bg-surface-main text-forest-success font-semibold shadow-subtle'
                  : 'text-ink-secondary hover:text-ink-primary'
              }`}
            >
              Resolved ({resolvedCount})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className={`px-3 py-1.5 rounded font-mono text-xs transition-colors ${
                statusFilter === 'all'
                  ? 'bg-surface-main text-ink-primary font-semibold shadow-subtle'
                  : 'text-ink-secondary hover:text-ink-primary'
              }`}
            >
              All ({incidents.length})
            </button>
          </div>
        </div>

        <div className="flex items-center gap-3 text-[11px] text-ink-secondary">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-restrained-red" /> Critical / Reported
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-muted-amber" /> Under Work
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-forest-success" /> Resolved
          </span>
        </div>
      </div>

      {error && (
        <div className="m-4 p-3 rounded-md bg-red-soft border border-restrained-red/25 text-xs text-restrained-red">
          {error}
        </div>
      )}

      {/* Map + Inspector Panel */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 p-4 sm:p-5">
        <div className="lg:col-span-8 xl:col-span-9 surface-card p-2.5">
          {loading ? (
            <div className="h-[540px] flex items-center justify-center bg-surface-warm rounded text-xs text-ink-secondary">
              Loading OpenStreetMap markers...
            </div>
          ) : (
            <OutageMap
              incidents={filteredIncidents}
              center={mapCenter}
              zoom={13}
              selectedIncidentId={selectedIncident?._id}
              onSelectIncident={(inc) => {
                setSelectedIncident(inc);
                setActionMsg('');
              }}
              heightClass="h-[520px] lg:h-[620px]"
            />
          )}
        </div>

        <aside className="lg:col-span-4 xl:col-span-3 surface-card p-5 flex flex-col gap-4">
          {selectedIncident ? (
            <>
              <div className="pb-4 border-b border-enterprise-border flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono text-xs font-semibold text-brand-blue">
                    {selectedIncident.incidentId}
                  </span>
                  <h2 className="text-base font-semibold text-brand-navy mt-1">
                    {selectedIncident.locality}
                  </h2>
                  <p className="text-xs text-ink-secondary mt-0.5 inline-flex items-start gap-1">
                    <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5 text-brand-blue" />
                    <span>{selectedIncident.address}</span>
                  </p>
                </div>
                <StatusBadge status={selectedIncident.status} />
              </div>

              <dl className="grid grid-cols-2 gap-3 p-3.5 rounded-lg bg-surface-warm border border-enterprise-border text-xs">
                <div>
                  <dt className="text-ink-secondary text-[11px]">Issue type</dt>
                  <dd className="font-semibold text-ink-primary mt-0.5">
                    {selectedIncident.category}
                  </dd>
                </div>
                <div>
                  <dt className="text-ink-secondary text-[11px]">Confirmations</dt>
                  <dd className="font-mono font-semibold text-brand-blue mt-0.5">
                    {selectedIncident.confirmations?.length || 0}
                  </dd>
                </div>
                <div>
                  <dt className="text-ink-secondary text-[11px]">Reported time</dt>
                  <dd className="font-mono text-ink-primary mt-0.5">
                    {formatDateTime(selectedIncident.createdAt)}
                  </dd>
                </div>
                <div>
                  <dt className="text-ink-secondary text-[11px]">Est. restoration</dt>
                  <dd className="font-mono text-forest-success mt-0.5">
                    {selectedIncident.estimatedRestoration || 'Not available'}
                  </dd>
                </div>
              </dl>

              <p className="text-xs text-ink-secondary leading-relaxed">
                {selectedIncident.description}
              </p>

              <div className="p-3 rounded-md bg-brand-blue-tint border border-brand-blue/15 text-[11px] text-ink-secondary leading-relaxed">
                Community confirmations reflect resident reports, not official utility verification.
                Restoration times are estimates.
              </div>

              {actionMsg && (
                <div className="p-2.5 rounded-md bg-brand-blue-soft border border-brand-blue/25 text-xs text-brand-navy">
                  {actionMsg}
                </div>
              )}

              <div className="mt-auto pt-4 border-t border-enterprise-border flex flex-col gap-2">
                {selectedIncident.status !== 'Resolved' && (
                  <button
                    type="button"
                    onClick={() => handleConfirm(selectedIncident)}
                    className="w-full py-2.5 rounded-md bg-brand-navy text-white text-xs font-medium hover:bg-brand-blue transition-colors inline-flex items-center justify-center gap-1.5"
                  >
                    <ThumbsUp className="w-3.5 h-3.5" />
                    <span>
                      {user && (selectedIncident.confirmations || []).includes(user.id)
                        ? 'Remove My Confirmation'
                        : 'I am also experiencing this issue'}
                    </span>
                  </button>
                )}
                <Link
                  to={`/incidents/${selectedIncident._id}`}
                  className="w-full py-2.5 rounded-md border border-enterprise-border bg-surface-main text-brand-navy text-xs font-medium text-center hover:border-brand-navy transition-colors inline-flex items-center justify-center gap-1.5"
                >
                  <span>View Details &amp; Timeline</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </>
          ) : (
            <div className="text-xs text-ink-secondary py-12 text-center">
              No incidents match the current filters. Try clearing your filter selection.
            </div>
          )}
        </aside>
      </div>
    </div>
  );

  if (user) {
    return <AppLayout pageTitle="Live Outage Map">{content}</AppLayout>;
  }

  return (
    <div className="min-h-screen flex flex-col bg-surface-main text-ink-primary">
      <header className="h-16 bg-surface-main border-b border-enterprise-border px-4 sm:px-6 flex items-center justify-between gap-3 sticky top-0 z-30">
        <div className="flex items-center gap-3">
          <Link to="/" className="flex items-center gap-2.5">
            <img
              src="/images/bijlibuddy-logo.png"
              alt="BijliBuddy"
              className="w-9 h-9 object-contain rounded-md border border-enterprise-border bg-surface-warm p-0.5"
            />
            <span className="text-sm font-semibold text-brand-navy">BijliBuddy</span>
          </Link>
          <span className="text-enterprise-border-strong">|</span>
          <h1 className="text-sm font-semibold text-ink-primary">Live Outage Map</h1>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/login"
            className="px-3.5 py-2 rounded-md border border-enterprise-border text-xs font-medium text-ink-primary hover:bg-surface-warm"
          >
            Login
          </Link>
          <Link
            to="/register"
            className="px-3.5 py-2 rounded-md bg-brand-navy text-white text-xs font-medium hover:bg-brand-blue"
          >
            Report Issue
          </Link>
        </div>
      </header>
      {content}
    </div>
  );
}
