import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Layers,
  MapPin,
  Radio,
  ShieldAlert,
  Users,
  Wrench,
  Zap
} from 'lucide-react';
import OutageMap from '../components/OutageMap';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { getHomePathForRole } from '../components/ProtectedRoute';
import api, { formatDateTime } from '../services/api';

const FAQS = [
  {
    q: 'Are BijliBuddy updates official electricity department records?',
    a: 'No. BijliBuddy displays community-reported outages, neighbour confirmations, and updates published by platform administrators and field staff. All restoration times are estimates.'
  },
  {
    q: 'How does report grouping prevent duplicate incidents?',
    a: 'When residents in the same locality report the same issue category within a short window, BijliBuddy groups them under one shared incident so neighbours and staff see unified progress.'
  },
  {
    q: 'What should I do if I see a fallen wire or sparking transformer?',
    a: 'Stay at least 10 metres clear, do not touch wet poles or equipment, and immediately call Emergency (112) or your local DISCOM helpline (1912) before submitting a report.'
  }
];

export default function LandingPage() {
  const { user } = useAuth();
  const [summary, setSummary] = useState({
    stats: {
      activeIncidents: 0,
      affectedLocalities: 0,
      communityReports: 0,
      resolvedIncidents: 0
    },
    recentIncidents: []
  });
  const [allIncidents, setAllIncidents] = useState([]);
  const [selectedMapIncident, setSelectedMapIncident] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const [sumRes, incRes] = await Promise.all([
          api.get('/incidents/public-summary'),
          api.get('/incidents')
        ]);
        setSummary(sumRes.data);
        const list = incRes.data.incidents || [];
        setAllIncidents(list);
        if (list.length > 0) {
          setSelectedMapIncident(list[0]);
        }
      } catch (error) {
        // Keep safe empty defaults if backend is unreachable
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const primaryIncident = selectedMapIncident || summary.recentIncidents[0] || null;
  const activeMapIncidents = allIncidents.filter((i) => i.status !== 'Resolved');

  return (
    <div className="min-h-screen flex flex-col bg-surface-main text-ink-primary">
      {/* 1. Sticky Enterprise Navigation */}
      <header className="sticky top-0 z-40 bg-surface-main/95 backdrop-blur-[2px] border-b border-enterprise-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-3 shrink-0 group">
            <img
              src="/images/bijlibuddy-logo.png"
              alt="BijliBuddy"
              className="w-9 h-9 object-contain rounded-md border border-enterprise-border bg-surface-warm p-0.5 transition-transform duration-150 group-hover:scale-[1.03]"
            />
            <div className="flex flex-col">
              <span className="text-sm font-semibold tracking-tight text-brand-navy leading-none">
                BijliBuddy
              </span>
              <span className="text-[11px] text-ink-secondary leading-none mt-1">
                Community Outage Platform
              </span>
            </div>
          </Link>

          <nav className="hidden lg:flex items-center gap-7 text-xs font-medium text-ink-secondary">
            <a
              href="#top"
              className="py-1 border-b-2 border-transparent hover:border-brand-blue hover:text-brand-navy transition-colors"
            >
              Home
            </a>
            <Link
              to="/map"
              className="py-1 border-b-2 border-transparent hover:border-brand-blue hover:text-brand-navy transition-colors"
            >
              Live Outage Map
            </Link>
            <a
              href="#how-it-works"
              className="py-1 border-b-2 border-transparent hover:border-brand-blue hover:text-brand-navy transition-colors"
            >
              How It Works
            </a>
            <a
              href="#safety"
              className="py-1 border-b-2 border-transparent hover:border-brand-blue hover:text-brand-navy transition-colors"
            >
              Safety Information
            </a>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            {user ? (
              <Link
                to={getHomePathForRole(user.role)}
                className="px-3.5 py-2 rounded-md border border-enterprise-border bg-surface-main text-xs font-medium text-brand-navy hover:bg-surface-warm transition-colors"
              >
                Open Dashboard
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="hidden sm:inline-flex px-3.5 py-2 rounded-md border border-enterprise-border bg-surface-main text-xs font-medium text-ink-primary hover:border-brand-navy hover:text-brand-navy transition-colors"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="hidden md:inline-flex px-3.5 py-2 rounded-md bg-surface-stone border border-enterprise-border text-xs font-medium text-ink-primary hover:bg-brand-blue-soft transition-colors"
                >
                  Get Started
                </Link>
              </>
            )}
            <Link
              to={user ? '/report' : '/login'}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-brand-navy text-white text-xs font-medium shadow-subtle hover:bg-brand-blue transition-colors"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Report an Outage</span>
            </Link>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* 2. Editorial Hero Section */}
        <section className="relative bg-surface-main border-b border-enterprise-border overflow-hidden">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Copy & CTAs */}
            <div className="lg:col-span-6 space-y-6 animate-reveal">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-blue-tint border border-brand-blue/20">
                <span className="w-2 h-2 rounded-full bg-forest-success" />
                <span className="font-mono text-[11px] font-medium tracking-wider uppercase text-brand-navy">
                  Community-Powered Electricity Monitoring
                </span>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-semibold tracking-tight text-brand-navy leading-[1.14]">
                Your neighbourhood. Your power status. One place to know.
              </h1>

              <p className="text-base text-ink-secondary leading-relaxed max-w-xl">
                Stay informed about electricity outages, report local issues and follow community
                updates in one place. Nearby resident reports are grouped cleanly onto a shared
                map with transparent investigation timelines.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  to="/map"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-brand-navy text-white text-sm font-medium shadow-card hover:bg-brand-blue transition-all duration-150"
                >
                  <MapPin className="w-4 h-4" />
                  <span>Explore Live Map</span>
                </Link>
                <Link
                  to={user ? '/report' : '/register'}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md border border-enterprise-border-strong bg-surface-main text-brand-navy text-sm font-medium hover:bg-surface-warm hover:border-brand-navy transition-all duration-150"
                >
                  <Zap className="w-4 h-4 text-brand-blue" />
                  <span>Report an Issue</span>
                </Link>
              </div>

              <div className="pt-3 border-t border-enterprise-border flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-ink-secondary">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-forest-success" />
                  Community-reported visibility
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-brand-blue" />
                  Restoration times labelled as estimates
                </span>
              </div>
            </div>

            {/* Right Layered Product + Infrastructure Composition */}
            <div className="lg:col-span-6">
              <div className="relative p-3 sm:p-4 rounded-xl bg-brand-blue-soft border border-enterprise-border shadow-elevated">
                <div className="relative rounded-lg overflow-hidden border border-enterprise-border bg-surface-main">
                  <img
                    src="/images/indian-neighbourhood.jpg"
                    alt="Indian residential neighbourhood avenue with overhead power distribution poles"
                    className="w-full h-72 sm:h-80 object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-brand-navy/70 via-brand-navy/15 to-transparent" />

                  {/* Top Locality Status Indicator */}
                  <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md bg-surface-main/95 border border-enterprise-border shadow-subtle text-xs">
                      <span className="w-2 h-2 rounded-full bg-forest-success" />
                      <span className="font-medium text-brand-navy">
                        {summary.stats.affectedLocalities || 5} Localities Monitored
                      </span>
                    </div>
                    <Link
                      to="/map"
                      className="px-2.5 py-1.5 rounded-md bg-brand-navy text-white font-mono text-[11px] shadow-subtle hover:bg-brand-blue transition-colors"
                    >
                      Live Map →
                    </Link>
                  </div>

                  {/* Anchored Bottom Product Preview Strip */}
                  <div className="relative -mt-14 mx-3 mb-3 rounded-lg bg-surface-main border border-enterprise-border shadow-card p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-enterprise-border">
                      <div className="flex items-center gap-2">
                        <Radio className="w-3.5 h-3.5 text-brand-blue" />
                        <span className="text-xs font-semibold text-brand-navy">
                          {primaryIncident
                            ? `${primaryIncident.incidentId} • ${primaryIncident.locality}`
                            : 'Community Incident Telemetry'}
                        </span>
                      </div>
                      {primaryIncident && <StatusBadge status={primaryIncident.status} />}
                    </div>

                    <div className="pt-2.5 grid grid-cols-3 gap-3 text-xs">
                      <div>
                        <span className="text-[11px] text-ink-secondary block">Issue type</span>
                        <span className="font-medium text-ink-primary truncate block mt-0.5">
                          {primaryIncident ? primaryIncident.category : 'Outage monitoring'}
                        </span>
                      </div>
                      <div>
                        <span className="text-[11px] text-ink-secondary block">Confirmations</span>
                        <span className="font-mono font-semibold text-brand-blue block mt-0.5">
                          {primaryIncident
                            ? `${primaryIncident.confirmations?.length || 0} ${
                                (primaryIncident.confirmations?.length || 0) === 1
                                  ? 'neighbour'
                                  : 'neighbours'
                              }`
                            : 'Live counts'}
                        </span>
                      </div>
                      <div>
                        <span className="text-[11px] text-ink-secondary block">Est. restoration</span>
                        <span className="font-mono text-forest-success truncate block mt-0.5">
                          {primaryIncident?.estimatedRestoration || 'Updated by crew'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3. Sophisticated Statistics Area (Warm White) */}
        <section className="bg-surface-warm border-b border-enterprise-border">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
              <div>
                <span className="font-mono text-[11px] uppercase tracking-wider text-brand-blue">
                  Community-Reported Platform Metrics
                </span>
                <h2 className="text-sm font-semibold text-brand-navy mt-0.5">
                  Real-time summary aggregated from submitted reports
                </h2>
              </div>
              <span className="text-xs text-ink-secondary">
                Independent community tracking • Not official utility telemetry
              </span>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <article className="surface-card surface-card-interactive p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-ink-secondary">Active incidents</span>
                  <span className="w-2.5 h-2.5 rounded-full bg-restrained-red" />
                </div>
                <div className="text-3xl font-semibold text-ink-primary tabular-nums mt-2">
                  {loading ? '—' : summary.stats.activeIncidents}
                </div>
                <p className="text-[11px] text-ink-secondary mt-1.5">
                  Open locality clusters currently tracked
                </p>
              </article>

              <article className="surface-card surface-card-interactive p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-ink-secondary">
                    Affected localities
                  </span>
                  <span className="w-2.5 h-2.5 rounded-full bg-brand-blue" />
                </div>
                <div className="text-3xl font-semibold text-ink-primary tabular-nums mt-2">
                  {loading ? '—' : summary.stats.affectedLocalities}
                </div>
                <p className="text-[11px] text-ink-secondary mt-1.5">
                  Distinct residential zones with logged activity
                </p>
              </article>

              <article className="surface-card surface-card-interactive p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-ink-secondary">Community reports</span>
                  <span className="w-2.5 h-2.5 rounded-full bg-muted-amber" />
                </div>
                <div className="text-3xl font-semibold text-ink-primary tabular-nums mt-2">
                  {loading ? '—' : summary.stats.communityReports}
                </div>
                <p className="text-[11px] text-ink-secondary mt-1.5">
                  Individual resident submissions stored
                </p>
              </article>

              <article className="surface-card surface-card-interactive p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-ink-secondary">Resolved incidents</span>
                  <span className="w-2.5 h-2.5 rounded-full bg-forest-success" />
                </div>
                <div className="text-3xl font-semibold text-ink-primary tabular-nums mt-2">
                  {loading ? '—' : summary.stats.resolvedIncidents}
                </div>
                <p className="text-[11px] text-ink-secondary mt-1.5">
                  Completed with field staff &amp; admin notes
                </p>
              </article>
            </div>
          </div>
        </section>

        {/* 4. Live Neighbourhood Monitoring (Soft Blue-Grey Background) */}
        <section className="bg-brand-blue-soft border-b border-enterprise-border py-14">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <span className="font-mono text-[11px] uppercase tracking-wider text-brand-blue">
                  Live Neighbourhood Monitoring
                </span>
                <h2 className="text-2xl font-semibold text-brand-navy mt-1">
                  Interactive Outage Map &amp; Locality Feed
                </h2>
                <p className="text-sm text-ink-secondary mt-1 max-w-2xl">
                  Explore live community-reported incidents across neighbourhoods on an interactive
                  OpenStreetMap canvas. Select any marker or locality row to inspect status.
                </p>
              </div>
              <Link
                to="/map"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-surface-main border border-enterprise-border text-xs font-semibold text-brand-navy shadow-subtle hover:border-brand-navy transition-colors w-fit"
              >
                <span>Open Full Live Map</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-8 bg-surface-main p-2.5 rounded-xl border border-enterprise-border shadow-card">
                <OutageMap
                  incidents={allIncidents}
                  center={
                    selectedMapIncident?.coordinates
                      ? [
                          selectedMapIncident.coordinates.lat,
                          selectedMapIncident.coordinates.lng
                        ]
                      : [30.892, 75.833]
                  }
                  zoom={13}
                  selectedIncidentId={selectedMapIncident?._id}
                  onSelectIncident={(inc) => setSelectedMapIncident(inc)}
                  heightClass="h-[420px]"
                />
              </div>

              <div className="lg:col-span-4 surface-card overflow-hidden">
                <div className="px-4 py-3.5 bg-brand-blue-tint border-b border-enterprise-border flex items-center justify-between">
                  <div>
                    <h3 className="text-xs font-semibold text-brand-navy">
                      Locality Status Summary
                    </h3>
                    <p className="text-[11px] text-ink-secondary mt-0.5">
                      {activeMapIncidents.length} active • {allIncidents.length} total recorded
                    </p>
                  </div>
                  <span className="font-mono text-[11px] text-brand-blue">OpenStreetMap</span>
                </div>

                <div className="divide-y divide-enterprise-border max-h-[372px] overflow-y-auto">
                  {allIncidents.length === 0 ? (
                    <div className="p-6 text-center text-xs text-ink-secondary">
                      {loading ? 'Loading map incidents...' : 'No incidents recorded yet.'}
                    </div>
                  ) : (
                    allIncidents.slice(0, 6).map((inc) => {
                      const active = selectedMapIncident?._id === inc._id;
                      return (
                        <button
                          key={inc._id}
                          type="button"
                          onClick={() => setSelectedMapIncident(inc)}
                          className={`w-full text-left px-4 py-3 transition-colors ${
                            active ? 'bg-brand-blue-tint/70' : 'hover:bg-surface-warm'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-xs font-medium text-brand-blue">
                              {inc.incidentId}
                            </span>
                            <StatusBadge status={inc.status} />
                          </div>
                          <div className="text-xs font-semibold text-ink-primary mt-1">
                            {inc.locality} — {inc.category}
                          </div>
                          <div className="mt-1 flex items-center justify-between text-[11px] text-ink-secondary">
                            <span>{inc.confirmations?.length || 0} confirmations</span>
                            <Link
                              to={`/incidents/${inc._id}`}
                              onClick={(e) => e.stopPropagation()}
                              className="text-brand-navy font-medium hover:underline"
                            >
                              Details →
                            </Link>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 5. How BijliBuddy Works (Horizontal Connected 3-Step Process) */}
        <section id="how-it-works" className="bg-surface-main border-b border-enterprise-border py-14">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="max-w-2xl mb-10">
              <span className="font-mono text-[11px] uppercase tracking-wider text-brand-blue">
                Simple Workflow
              </span>
              <h2 className="text-2xl font-semibold text-brand-navy mt-1">
                How BijliBuddy works
              </h2>
              <p className="text-sm text-ink-secondary mt-1.5">
                Designed to move neighbourhood outages from scattered guesswork to a clear,
                shared timeline.
              </p>
            </div>

            <div className="relative grid grid-cols-1 md:grid-cols-3 gap-8">
              {/* Connecting line on desktop */}
              <div
                className="hidden md:block absolute top-7 left-12 right-12 h-px bg-enterprise-border-strong"
                aria-hidden="true"
              />

              <div className="relative flex flex-col gap-3">
                <div className="flex items-center gap-3">
                  <div className="relative z-10 w-14 h-14 rounded-lg bg-brand-navy text-white flex items-center justify-center shadow-card">
                    <Zap className="w-5 h-5" />
                  </div>
                  <span className="font-mono text-xs font-semibold text-brand-blue bg-brand-blue-tint px-2.5 py-1 rounded">
                    STEP 01
                  </span>
                </div>
                <h3 className="text-base font-semibold text-brand-navy mt-1">
                  Report an electricity issue
                </h3>
                <p className="text-xs text-ink-secondary leading-relaxed">
                  Select the issue type, drop a pin on the street map, and attach an optional
                  photograph in under a minute.
                </p>
              </div>

              <div className="relative flex flex-col gap-3">
                <div className="flex items-center gap-3">
                  <div className="relative z-10 w-14 h-14 rounded-lg bg-surface-main border-2 border-brand-blue text-brand-blue flex items-center justify-center shadow-card">
                    <Users className="w-5 h-5" />
                  </div>
                  <span className="font-mono text-xs font-semibold text-muted-amber bg-amber-soft px-2.5 py-1 rounded">
                    STEP 02
                  </span>
                </div>
                <h3 className="text-base font-semibold text-brand-navy mt-1">
                  Neighbours confirm the incident
                </h3>
                <p className="text-xs text-ink-secondary leading-relaxed">
                  Nearby reports are clustered automatically and neighbours can confirm they are
                  experiencing the same fault.
                </p>
              </div>

              <div className="relative flex flex-col gap-3">
                <div className="flex items-center gap-3">
                  <div className="relative z-10 w-14 h-14 rounded-lg bg-success-soft border border-forest-success/35 text-forest-success flex items-center justify-center shadow-card">
                    <ClipboardCheck className="w-5 h-5" />
                  </div>
                  <span className="font-mono text-xs font-semibold text-forest-success bg-success-soft px-2.5 py-1 rounded">
                    STEP 03
                  </span>
                </div>
                <h3 className="text-base font-semibold text-brand-navy mt-1">
                  Track updates until resolution
                </h3>
                <p className="text-xs text-ink-secondary leading-relaxed">
                  Follow administrator reviews, assigned field crew notes, and estimated
                  restoration progress until power returns.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 6. Community-Powered Reporting (Warm White Editorial Split) */}
        <section className="bg-surface-warm border-b border-enterprise-border py-14">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6">
              <div className="relative rounded-xl overflow-hidden border border-enterprise-border shadow-card bg-surface-main p-2">
                <img
                  src="/images/substation-feeder.jpg"
                  alt="Urban distribution substation bay and overhead feeder lines"
                  className="w-full h-72 sm:h-80 object-cover rounded-lg"
                />
                <div className="mt-2 px-2 py-1.5 flex items-center justify-between text-[11px] text-ink-secondary">
                  <span>Feeder &amp; distribution transformer infrastructure</span>
                  <span className="font-mono text-brand-blue">Locality-level clustering</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 space-y-5">
              <span className="font-mono text-[11px] uppercase tracking-wider text-brand-blue">
                Community-Powered Reporting
              </span>
              <h2 className="text-2xl font-semibold text-brand-navy leading-snug">
                Multiple neighbour reports turn isolated complaints into clear shared incidents.
              </h2>
              <p className="text-sm text-ink-secondary leading-relaxed">
                Instead of creating ten separate entries for the same street blackout, BijliBuddy
                matches reports by locality, category, and proximity—preserving each household’s
                submission while giving everyone one unified incident timeline.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div className="p-4 rounded-lg bg-surface-main border border-enterprise-border">
                  <div className="text-xs font-semibold text-brand-navy">
                    Community Confirmations
                  </div>
                  <p className="text-xs text-ink-secondary mt-1 leading-relaxed">
                    Shows how many nearby residents confirmed the issue—clearly marked as
                    community-reported data.
                  </p>
                </div>
                <div className="p-4 rounded-lg bg-surface-main border border-enterprise-border">
                  <div className="text-xs font-semibold text-brand-navy">
                    Verified Staff Updates
                  </div>
                  <p className="text-xs text-ink-secondary mt-1 leading-relaxed">
                    Field staff and admins post investigation progress and restoration estimates
                    separately from citizen reports.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 7. Why BijliBuddy (Asymmetric Editorial Feature Layout) */}
        <section className="bg-surface-main border-b border-enterprise-border py-14">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <span className="font-mono text-[11px] uppercase tracking-wider text-brand-blue">
                  Platform Capabilities
                </span>
                <h2 className="text-2xl font-semibold text-brand-navy mt-1">Why BijliBuddy</h2>
              </div>
              <p className="text-xs text-ink-secondary max-w-md">
                Built around transparency between residents, coordinators, and field maintenance
                teams.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Highlight Bento 1 */}
              <div className="lg:col-span-5 rounded-xl bg-brand-blue-tint border border-brand-blue/15 p-6 flex flex-col justify-between gap-6">
                <div className="space-y-3">
                  <div className="w-10 h-10 rounded-lg bg-brand-navy text-white flex items-center justify-center">
                    <Activity className="w-5 h-5" />
                  </div>
                  <h3 className="text-lg font-semibold text-brand-navy">
                    Local outage visibility at a glance
                  </h3>
                  <p className="text-xs text-ink-secondary leading-relaxed">
                    Know immediately whether an outage is isolated to a single residence or
                    affecting the broader block, transformer, or feeder zone.
                  </p>
                </div>
                <div className="pt-4 border-t border-brand-blue/15 flex items-center justify-between text-xs">
                  <span className="text-brand-navy font-medium">Interactive OpenStreetMap</span>
                  <Link to="/map" className="text-brand-blue font-semibold hover:underline">
                    Explore map →
                  </Link>
                </div>
              </div>

              {/* Middle Stacked List (2 items) */}
              <div className="lg:col-span-4 flex flex-col gap-5">
                <div className="flex-1 surface-card surface-card-interactive p-5 flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-md bg-surface-stone border border-enterprise-border flex items-center justify-center shrink-0">
                    <Users className="w-4 h-4 text-brand-blue" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-brand-navy">
                      Community confirmations
                    </h3>
                    <p className="text-xs text-ink-secondary mt-1 leading-relaxed">
                      One-click confirmation prevents duplicate reports while validating incident
                      scope across neighbouring homes.
                    </p>
                  </div>
                </div>

                <div className="flex-1 surface-card surface-card-interactive p-5 flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-md bg-surface-stone border border-enterprise-border flex items-center justify-center shrink-0">
                    <Layers className="w-4 h-4 text-forest-success" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-brand-navy">
                      Transparent incident updates
                    </h3>
                    <p className="text-xs text-ink-secondary mt-1 leading-relaxed">
                      Every status change, technician note, and restoration estimate is timestamped
                      in a clear timeline.
                    </p>
                  </div>
                </div>
              </div>

              {/* Right Photo Feature Card (Field Coordination) */}
              <div className="lg:col-span-3 surface-card overflow-hidden flex flex-col">
                <img
                  src="/images/electrical-technician.jpg"
                  alt="Electrical maintenance technicians inspecting feeder distribution equipment"
                  className="w-full h-40 object-cover"
                />
                <div className="p-4 flex-1 flex flex-col justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-brand-navy">
                      Field staff coordination
                    </h3>
                    <p className="text-xs text-ink-secondary mt-1 leading-relaxed">
                      Dedicated dispatch console lets assigned technicians review site photos and
                      publish repair progress.
                    </p>
                  </div>
                  <span className="font-mono text-[11px] text-brand-blue">
                    Role-based workflows
                  </span>
                </div>
              </div>
            </div>

            {/* Bottom 2 complementary wide strips */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="p-5 rounded-lg bg-surface-warm border border-enterprise-border flex items-center gap-4">
                <div className="w-10 h-10 rounded-md bg-surface-main border border-enterprise-border flex items-center justify-center shrink-0">
                  <MapPin className="w-4 h-4 text-brand-blue" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-brand-navy">Interactive outage map</h3>
                  <p className="text-xs text-ink-secondary mt-0.5">
                    Filter incidents by category, locality, and active/resolved status with real
                    coordinates.
                  </p>
                </div>
              </div>

              <div className="p-5 rounded-lg bg-surface-warm border border-enterprise-border flex items-center gap-4">
                <div className="w-10 h-10 rounded-md bg-surface-main border border-enterprise-border flex items-center justify-center shrink-0">
                  <Wrench className="w-4 h-4 text-muted-amber" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-brand-navy">
                    End-to-end progress tracking
                  </h3>
                  <p className="text-xs text-ink-secondary mt-0.5">
                    Track every incident across 5 clear stages from initial report to verified
                    restoration.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 8. Recent Incidents (Light Stone Section with Elevated Table) */}
        <section className="bg-surface-stone border-b border-enterprise-border py-14">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="font-mono text-[11px] uppercase tracking-wider text-brand-blue">
                  Live Incident Log
                </span>
                <h2 className="text-2xl font-semibold text-brand-navy mt-1">
                  Recently reported incidents
                </h2>
              </div>
              <Link
                to="/map"
                className="text-xs font-semibold text-brand-blue hover:text-brand-navy transition-colors"
              >
                Explore all incidents on map →
              </Link>
            </div>

            <div className="surface-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-brand-blue-tint border-b border-enterprise-border">
                    <tr>
                      <th className="px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                        Location
                      </th>
                      <th className="px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                        Issue type
                      </th>
                      <th className="px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                        Status
                      </th>
                      <th className="px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                        Confirmations
                      </th>
                      <th className="px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                        Reported time
                      </th>
                      <th className="px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-ink-secondary text-right">
                        Details
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-enterprise-border text-xs">
                    {summary.recentIncidents.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-5 py-8 text-center text-ink-secondary">
                          {loading
                            ? 'Loading recent community incidents...'
                            : 'No community incidents reported yet.'}
                        </td>
                      </tr>
                    ) : (
                      summary.recentIncidents.map((inc) => (
                        <tr
                          key={inc._id}
                          className="hover:bg-surface-warm transition-colors duration-100"
                        >
                          <td className="px-5 py-3.5">
                            <div className="font-semibold text-ink-primary">{inc.locality}</div>
                            <div className="font-mono text-[11px] text-brand-blue">
                              {inc.incidentId}
                            </div>
                          </td>
                          <td className="px-5 py-3.5 text-ink-secondary">{inc.category}</td>
                          <td className="px-5 py-3.5">
                            <StatusBadge status={inc.status} />
                          </td>
                          <td className="px-5 py-3.5 font-mono font-medium text-ink-primary">
                            {inc.confirmations?.length || 0}
                          </td>
                          <td className="px-5 py-3.5 text-ink-secondary">
                            {formatDateTime(inc.createdAt)}
                          </td>
                          <td className="px-5 py-3.5 text-right">
                            <Link
                              to={`/incidents/${inc._id}`}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-enterprise-border bg-surface-main text-xs font-medium text-brand-navy hover:border-brand-navy transition-colors"
                            >
                              <span>View details</span>
                              <ArrowRight className="w-3 h-3" />
                            </Link>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>

        {/* 9. Electrical Safety Information (Warm-Neutral Background + Dot Pattern) */}
        <section id="safety" className="warm-dot-pattern border-b border-enterprise-border py-14">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="bg-surface-main border border-enterprise-border rounded-xl shadow-card overflow-hidden grid grid-cols-1 lg:grid-cols-12">
              <div className="lg:col-span-5 relative">
                <img
                  src="/images/fallen-wire.jpg"
                  alt="Cordoned-off sagging overhead wire safety hazard on residential street"
                  className="w-full h-64 lg:h-full object-cover"
                />
              </div>

              <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
                <div className="space-y-3">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-red-soft border border-restrained-red/25 text-xs font-medium text-restrained-red">
                    <ShieldAlert className="w-4 h-4" />
                    <span>Electrical Safety Advisory</span>
                  </div>
                  <h2 className="text-xl font-semibold text-brand-navy">
                    Safety comes first around damaged poles, wires, or transformers
                  </h2>
                  <p className="text-xs text-ink-secondary leading-relaxed">
                    Community reporting helps inform your neighbours, but physical hazards require
                    immediate emergency response. Never approach or touch downed conductors or
                    sparking distribution equipment.
                  </p>
                  <ul className="text-xs text-ink-secondary space-y-2 pt-1">
                    <li className="flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-restrained-red mt-1.5 shrink-0" />
                      <span>
                        Maintain at least <strong className="text-ink-primary">10 metres</strong>{' '}
                        clearance from fallen overhead lines and wet utility poles.
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-restrained-red mt-1.5 shrink-0" />
                      <span>
                        Call Emergency <strong className="text-ink-primary">112</strong> or your
                        electricity helpline <strong className="text-ink-primary">1912</strong>{' '}
                        before logging a community warning.
                      </span>
                    </li>
                  </ul>
                </div>

                <div className="pt-4 border-t border-enterprise-border flex flex-wrap items-center justify-between gap-3">
                  <span className="font-mono text-xs text-ink-secondary">
                    Emergency: 112 • Electricity Helpline: 1912
                  </span>
                  <Link
                    to={user ? '/report' : '/login'}
                    className="px-4 py-2 rounded-md bg-restrained-red text-white text-xs font-medium hover:opacity-95 transition-opacity"
                  >
                    Report an Electrical Hazard
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* FAQs */}
        <section className="bg-surface-main py-14">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
            <div>
              <span className="font-mono text-[11px] uppercase tracking-wider text-brand-blue">
                Clarity &amp; Trust
              </span>
              <h2 className="text-xl font-semibold text-brand-navy mt-1">
                Frequently Asked Questions
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {FAQS.map((item) => (
                <div
                  key={item.q}
                  className="p-5 rounded-lg bg-surface-warm border border-enterprise-border space-y-2"
                >
                  <h3 className="text-xs font-semibold text-brand-navy leading-snug">{item.q}</h3>
                  <p className="text-xs text-ink-secondary leading-relaxed">{item.a}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* 10. Refined Enterprise Footer */}
      <footer className="bg-surface-stone border-t border-enterprise-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 text-xs">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <img
                src="/images/bijlibuddy-logo.png"
                alt="BijliBuddy"
                className="w-8 h-8 object-contain rounded border border-enterprise-border bg-surface-main p-0.5"
              />
              <span className="text-sm font-semibold text-brand-navy">BijliBuddy</span>
            </div>
            <p className="text-ink-secondary leading-relaxed">
              Know the outage. Track the issue. Stay informed. Community-powered electricity outage
              monitoring for residential neighbourhoods.
            </p>
          </div>

          <div className="space-y-2.5">
            <div className="font-semibold text-brand-navy">Navigation</div>
            <ul className="space-y-1.5 text-ink-secondary">
              <li>
                <a href="#top" className="hover:text-brand-blue">
                  Home
                </a>
              </li>
              <li>
                <Link to="/map" className="hover:text-brand-blue">
                  Live Outage Map
                </Link>
              </li>
              <li>
                <a href="#how-it-works" className="hover:text-brand-blue">
                  How It Works
                </a>
              </li>
              <li>
                <a href="#safety" className="hover:text-brand-blue">
                  Safety Information
                </a>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <div className="font-semibold text-brand-navy">Platform</div>
            <ul className="space-y-1.5 text-ink-secondary">
              <li>
                <Link to="/login" className="hover:text-brand-blue">
                  Resident &amp; Staff Login
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-brand-blue">
                  Resident Registration
                </Link>
              </li>
              <li>
                <Link to={user ? '/report' : '/login'} className="hover:text-brand-blue">
                  Report an Outage
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <div className="font-semibold text-brand-navy">Safety &amp; Contact</div>
            <p className="text-ink-secondary leading-relaxed">
              For live wire or transformer emergencies, call <strong className="text-ink-primary">112</strong> or electricity helpline <strong className="text-ink-primary">1912</strong>.
            </p>
            <p className="font-mono text-[11px] text-ink-secondary">support@bijlibuddy.in</p>
          </div>
        </div>

        <div className="border-t border-enterprise-border py-4 px-4 sm:px-6">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink-secondary">
            <span>© {new Date().getFullYear()} BijliBuddy Community Outage Platform.</span>
            <span>Community-reported data • Estimates are not official utility schedules.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
