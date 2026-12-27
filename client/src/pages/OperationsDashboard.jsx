import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import AppLayout from '../components/AppLayout';
import { StatusBadge } from '../components/StatusBadge';
import api, { LUDHIANA_LOCALITIES, getErrorMessage } from '../services/api';

const TOPOLOGY_POSITIONS = {
  'Civil Lines': { x: 240, y: 95 },
  'Model Town': { x: 470, y: 215 },
  'Sarabha Nagar': { x: 345, y: 295 },
  Dugri: { x: 590, y: 310 },
  'Ferozepur Road': { x: 580, y: 85 }
};

export default function OperationsDashboard() {
  const [incidents, setIncidents] = useState([]);
  const [selectedLocality, setSelectedLocality] = useState('Model Town');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        const res = await api.get('/incidents');
        setIncidents(res.data.incidents || []);
      } catch (err) {
        setError(getErrorMessage(err, 'Unable to load operations telemetry.'));
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const activeIncidents = incidents.filter((i) => i.status !== 'Resolved');
  const investigatingCount = incidents.filter(
    (i) => i.status === 'Under Investigation' || i.status === 'Work in Progress'
  ).length;
  const resolvedCount = incidents.filter((i) => i.status === 'Resolved').length;
  const affectedLocalitiesCount = new Set(activeIncidents.map((i) => i.locality)).size;
  const totalConfirmations = incidents.reduce(
    (sum, item) => sum + (item.confirmations?.length || 0),
    0
  );

  const selectedLocalityIncidents = incidents.filter((i) => i.locality === selectedLocality);

  function getLocalityColor(locName) {
    const locActive = activeIncidents.filter((i) => i.locality === locName);
    if (locActive.length === 0) return '#477B65';
    if (locActive.some((i) => i.priority === 'Critical' || i.status === 'Reported')) {
      return '#B94C48';
    }
    return '#B68A42';
  }

  return (
    <AppLayout pageTitle="Main Operations Dashboard">
      <div className="p-4 sm:p-6 lg:p-8 max-w-7xl space-y-6 animate-reveal">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-enterprise-border">
          <div>
            <span className="font-mono text-[11px] uppercase tracking-wider text-brand-blue">
              Network Topology &amp; Locality Monitor
            </span>
            <h1 className="text-2xl font-semibold text-brand-navy mt-0.5">
              Operations Centre
            </h1>
          </div>
          <Link
            to="/map"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-brand-navy text-white text-xs font-medium hover:bg-brand-blue transition-colors w-fit"
          >
            <span>Open Full Leaflet Map</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {error && (
          <div className="p-3 rounded-md bg-red-soft border border-restrained-red/25 text-xs text-restrained-red">
            {error}
          </div>
        )}

        {/* Top 5 Operational Statistics */}
        <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          <div className="surface-card surface-card-interactive p-4">
            <span className="text-xs text-ink-secondary block">Active incidents</span>
            <span className="text-2xl font-semibold text-restrained-red tabular-nums mt-1.5 block">
              {loading ? '—' : activeIncidents.length}
            </span>
          </div>
          <div className="surface-card surface-card-interactive p-4">
            <span className="text-xs text-ink-secondary block">Affected localities</span>
            <span className="text-2xl font-semibold text-muted-amber tabular-nums mt-1.5 block">
              {loading ? '—' : affectedLocalitiesCount}
            </span>
          </div>
          <div className="surface-card surface-card-interactive p-4">
            <span className="text-xs text-ink-secondary block">Community confirmations</span>
            <span className="text-2xl font-semibold text-brand-blue tabular-nums mt-1.5 block">
              {loading ? '—' : totalConfirmations}
            </span>
          </div>
          <div className="surface-card surface-card-interactive p-4">
            <span className="text-xs text-ink-secondary block">Under investigation</span>
            <span className="text-2xl font-semibold text-brand-navy tabular-nums mt-1.5 block">
              {loading ? '—' : investigatingCount}
            </span>
          </div>
          <div className="col-span-2 sm:col-span-1 surface-card surface-card-interactive p-4">
            <span className="text-xs text-ink-secondary block">Resolved incidents</span>
            <span className="text-2xl font-semibold text-forest-success tabular-nums mt-1.5 block">
              {loading ? '—' : resolvedCount}
            </span>
          </div>
        </section>

        {/* Topology + Side Monitoring Panels */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <section className="xl:col-span-7 surface-card flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 bg-brand-blue-tint border-b border-enterprise-border flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-brand-navy">
                Locality Community Outage Topology — Ludhiana
              </h2>
              <div className="flex items-center gap-3 text-[11px]">
                <span className="inline-flex items-center gap-1.5 text-forest-success">
                  <span className="w-2 h-2 rounded-full bg-forest-success" /> No active outage
                </span>
                <span className="inline-flex items-center gap-1.5 text-muted-amber">
                  <span className="w-2 h-2 rounded-full bg-muted-amber" /> Under work
                </span>
                <span className="inline-flex items-center gap-1.5 text-restrained-red">
                  <span className="w-2 h-2 rounded-full bg-restrained-red" /> Reported / Critical
                </span>
              </div>
            </div>

            <div className="engineering-grid p-4 flex-1 flex flex-col justify-between gap-3">
              <svg viewBox="0 0 720 380" className="w-full h-auto block">
                <g fill="none" stroke="#315F91" strokeWidth="1.5">
                  <path d="M 105 190 L 240 95 L 580 85" strokeDasharray="5 3" />
                  <path d="M 105 190 L 345 295 L 590 310" />
                  <path d="M 240 95 L 470 215 L 590 310" strokeDasharray="4 3" />
                </g>

                <rect
                  x="68"
                  y="166"
                  width="74"
                  height="46"
                  rx="6"
                  fill="#FFFFFF"
                  stroke="#20364D"
                  strokeWidth="1.75"
                />
                <text
                  x="105"
                  y="193"
                  textAnchor="middle"
                  fill="#20364D"
                  fontFamily="IBM Plex Mono, monospace"
                  fontSize="11"
                  fontWeight="600"
                >
                  LUDHIANA
                </text>

                {LUDHIANA_LOCALITIES.map((loc) => {
                  const pos = TOPOLOGY_POSITIONS[loc.name] || { x: 360, y: 190 };
                  const color = getLocalityColor(loc.name);
                  const count = activeIncidents.filter((i) => i.locality === loc.name).length;
                  const isSelected = selectedLocality === loc.name;

                  return (
                    <g
                      key={loc.name}
                      className="cursor-pointer"
                      onClick={() => setSelectedLocality(loc.name)}
                    >
                      {isSelected && (
                        <circle
                          cx={pos.x}
                          cy={pos.y}
                          r="18"
                          fill={color}
                          fillOpacity="0.14"
                        />
                      )}
                      <circle
                        cx={pos.x}
                        cy={pos.y}
                        r="10"
                        fill="#FFFFFF"
                        stroke={color}
                        strokeWidth="2.5"
                      />
                      <circle cx={pos.x} cy={pos.y} r="4" fill={color} />
                      <text
                        x={pos.x}
                        y={loc.name === 'Sarabha Nagar' || loc.name === 'Dugri' ? pos.y + 24 : pos.y - 16}
                        textAnchor="middle"
                        fill="#202733"
                        fontSize="11"
                        fontWeight="600"
                      >
                        {loc.name} ({count} active)
                      </text>
                    </g>
                  );
                })}
              </svg>

              <div className="bg-surface-main border border-enterprise-border rounded-md p-3 flex items-center justify-between text-xs shadow-subtle">
                <span>
                  Selected locality:{' '}
                  <strong className="font-mono text-brand-navy">{selectedLocality}</strong>
                </span>
                <span className="text-ink-secondary">
                  {selectedLocalityIncidents.length} total recorded incidents
                </span>
              </div>
            </div>
          </section>

          <div className="xl:col-span-5 space-y-4">
            <section className="surface-card overflow-hidden">
              <div className="px-4 py-3 bg-brand-blue-tint border-b border-enterprise-border flex items-center justify-between">
                <span className="text-xs font-semibold text-brand-navy">
                  Incidents in {selectedLocality}
                </span>
                <Link to="/map" className="text-xs font-medium text-brand-blue hover:underline">
                  Open Map →
                </Link>
              </div>
              {selectedLocalityIncidents.length === 0 ? (
                <p className="p-4 text-xs text-ink-secondary">
                  No incidents logged for this locality.
                </p>
              ) : (
                <div className="divide-y divide-enterprise-border">
                  {selectedLocalityIncidents.map((inc) => (
                    <Link
                      key={inc._id}
                      to={`/incidents/${inc._id}`}
                      className="p-3.5 flex items-center justify-between gap-2 hover:bg-surface-warm transition-colors text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-mono font-medium text-brand-blue">
                          {inc.incidentId}
                        </div>
                        <div className="text-ink-primary font-medium truncate mt-0.5">
                          {inc.category}
                        </div>
                      </div>
                      <StatusBadge status={inc.status} />
                    </Link>
                  ))}
                </div>
              )}
            </section>

            <section className="surface-card overflow-hidden">
              <div className="px-4 py-3 bg-surface-warm border-b border-enterprise-border flex items-center justify-between">
                <span className="text-xs font-semibold text-brand-navy">
                  Recent Platform Incidents
                </span>
                <Link
                  to="/admin?tab=incidents"
                  className="text-xs font-medium text-brand-blue hover:underline"
                >
                  Manage Queue →
                </Link>
              </div>
              <div className="divide-y divide-enterprise-border text-xs">
                {incidents.slice(0, 5).map((inc) => (
                  <Link
                    key={inc._id}
                    to={`/incidents/${inc._id}`}
                    className="px-4 py-2.5 flex items-center justify-between gap-2 hover:bg-surface-warm transition-colors"
                  >
                    <span className="font-mono text-brand-blue">{inc.incidentId}</span>
                    <span className="truncate text-ink-primary flex-1">{inc.locality}</span>
                    <StatusBadge status={inc.status} />
                  </Link>
                ))}
              </div>
            </section>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
