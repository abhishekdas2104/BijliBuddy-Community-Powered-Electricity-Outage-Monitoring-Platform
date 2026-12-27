import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import {
  Activity,
  CheckCircle2,
  Clock,
  FileText,
  GitMerge,
  Search,
  ShieldAlert
} from 'lucide-react';
import AppLayout from '../components/AppLayout';
import { PriorityBadge, StatusBadge } from '../components/StatusBadge';
import api, {
  INCIDENT_STATUSES,
  formatDateTime,
  getErrorMessage
} from '../services/api';

const PAGE_SIZE = 8;

export default function AdminDashboard() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'overview';

  const [stats, setStats] = useState(null);
  const [recentActivity, setRecentActivity] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [reports, setReports] = useState([]);
  const [users, setUsers] = useState([]);
  const [analytics, setAnalytics] = useState(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [incidentPage, setIncidentPage] = useState(1);
  const [reportPage, setReportPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  // Progress update modal state
  const [editingIncident, setEditingIncident] = useState(null);
  const [editStatus, setEditStatus] = useState('');
  const [editEta, setEditEta] = useState('');
  const [editNoteTitle, setEditNoteTitle] = useState('');
  const [editNoteDesc, setEditNoteDesc] = useState('');

  // Merge duplicates state
  const [mergeSourceId, setMergeSourceId] = useState('');
  const [mergeTargetId, setMergeTargetId] = useState('');

  async function loadAdminData() {
    try {
      setLoading(true);
      const [statsRes, incRes, rptRes, usrRes, anaRes] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/incidents'),
        api.get('/reports'),
        api.get('/admin/users'),
        api.get('/admin/analytics')
      ]);

      setStats(statsRes.data.stats);
      setRecentActivity(statsRes.data.recentActivity || []);
      setIncidents(incRes.data.incidents || []);
      setReports(rptRes.data.reports || []);
      setUsers(usrRes.data.users || []);
      setAnalytics(anaRes.data);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load administrator data.'));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAdminData();
  }, []);

  const fieldStaffList = users.filter((u) => u.role === 'field_staff');

  async function handleAssignStaff(incidentId, staffId) {
    if (!staffId) return;
    try {
      setFeedback('');
      const res = await api.patch(`/admin/incidents/${incidentId}/assign`, { staffId });
      setFeedback(res.data.message);
      await loadAdminData();
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to assign field staff.'));
    }
  }

  function openProgressModal(incident) {
    setEditingIncident(incident);
    setEditStatus(incident.status);
    setEditEta(incident.estimatedRestoration || '');
    setEditNoteTitle('');
    setEditNoteDesc('');
  }

  async function handleSaveProgress(event) {
    event.preventDefault();
    if (!editingIncident) return;
    try {
      setFeedback('');
      await api.patch(`/incidents/${editingIncident._id}/progress`, {
        status: editStatus,
        estimatedRestoration: editEta,
        title: editNoteTitle || `Administrator update (${editStatus})`,
        description: editNoteDesc || `Incident status updated to ${editStatus}.`
      });
      setFeedback(`Updated ${editingIncident.incidentId} successfully.`);
      setEditingIncident(null);
      await loadAdminData();
    } catch (err) {
      setError(getErrorMessage(err, 'Could not save incident update.'));
    }
  }

  async function handleVerifyReport(reportId) {
    try {
      setFeedback('');
      const res = await api.patch(`/admin/reports/${reportId}/verify`);
      setFeedback(res.data.message);
      await loadAdminData();
    } catch (err) {
      setError(getErrorMessage(err, 'Could not verify report.'));
    }
  }

  async function handleMergeIncidents(event) {
    event.preventDefault();
    setError('');
    setFeedback('');
    if (!mergeSourceId || !mergeTargetId || mergeSourceId === mergeTargetId) {
      setError('Select two different incidents to merge.');
      return;
    }
    try {
      const res = await api.post('/incidents/merge', {
        sourceIncidentId: mergeSourceId,
        targetIncidentId: mergeTargetId
      });
      setFeedback(res.data.message);
      setMergeSourceId('');
      setMergeTargetId('');
      await loadAdminData();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to merge incidents.'));
    }
  }

  async function handleToggleUserActive(userItem) {
    try {
      await api.patch(`/admin/users/${userItem._id}`, { isActive: !userItem.isActive });
      setFeedback(`Updated account status for ${userItem.name}.`);
      await loadAdminData();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to update user.'));
    }
  }

  const filteredIncidents = incidents.filter((inc) => {
    if (statusFilter !== 'all' && inc.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      const hay = `${inc.incidentId} ${inc.locality} ${inc.category} ${inc.address}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const totalIncidentPages = Math.max(1, Math.ceil(filteredIncidents.length / PAGE_SIZE));
  const pagedIncidents = filteredIncidents.slice(
    (incidentPage - 1) * PAGE_SIZE,
    incidentPage * PAGE_SIZE
  );

  const totalReportPages = Math.max(1, Math.ceil(reports.length / PAGE_SIZE));
  const pagedReports = reports.slice((reportPage - 1) * PAGE_SIZE, reportPage * PAGE_SIZE);

  function formatDuration(minutes) {
    if (!minutes) return '—';
    const hrs = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`;
  }

  return (
    <AppLayout pageTitle="Administrator Control Centre">
      <div className="p-4 sm:p-6 lg:p-8 max-w-7xl space-y-6 animate-reveal">
        {/* Header & Tab Switcher */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-enterprise-border">
          <div>
            <span className="font-mono text-[11px] uppercase tracking-wider text-brand-blue">
              Administrator Workspace
            </span>
            <h1 className="text-2xl font-semibold text-brand-navy mt-0.5">
              Incident Management, Verification &amp; Analytics
            </h1>
          </div>

          <div className="inline-flex flex-wrap sm:flex-nowrap items-center gap-1 rounded-lg border border-enterprise-border bg-surface-main p-1 shadow-subtle shrink-0">
            {[
              { id: 'overview', label: 'Overview' },
              { id: 'incidents', label: 'Incidents' },
              { id: 'reports', label: 'Reports' },
              { id: 'users', label: 'Users & Staff' },
              { id: 'analytics', label: 'Analytics' }
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSearchParams(tab.id === 'overview' ? {} : { tab: tab.id })}
                className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                  activeTab === tab.id
                    ? 'bg-brand-navy text-white shadow-subtle'
                    : 'text-ink-secondary hover:text-brand-navy hover:bg-surface-warm'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-md bg-red-soft border border-restrained-red/25 text-xs text-restrained-red">
            {error}
          </div>
        )}
        {feedback && (
          <div className="p-3 rounded-md bg-success-soft border border-forest-success/25 text-xs text-forest-success">
            {feedback}
          </div>
        )}

        {/* Top 5 KPIs */}
        <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          <div className="surface-card surface-card-interactive p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs text-ink-secondary">Total reports</span>
              <FileText className="w-4 h-4 text-brand-blue" />
            </div>
            <div className="text-2xl font-semibold text-brand-navy tabular-nums">
              {loading ? '—' : stats?.totalReports ?? 0}
            </div>
          </div>

          <div className="surface-card surface-card-interactive p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs text-ink-secondary">Active incidents</span>
              <Activity className="w-4 h-4 text-restrained-red" />
            </div>
            <div className="text-2xl font-semibold text-restrained-red tabular-nums">
              {loading ? '—' : stats?.activeIncidents ?? 0}
            </div>
          </div>

          <div className="surface-card surface-card-interactive p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs text-ink-secondary">Pending verification</span>
              <ShieldAlert className="w-4 h-4 text-muted-amber" />
            </div>
            <div className="text-2xl font-semibold text-muted-amber tabular-nums">
              {loading ? '—' : stats?.pendingVerification ?? 0}
            </div>
          </div>

          <div className="surface-card surface-card-interactive p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs text-ink-secondary">Resolved incidents</span>
              <CheckCircle2 className="w-4 h-4 text-forest-success" />
            </div>
            <div className="text-2xl font-semibold text-forest-success tabular-nums">
              {loading ? '—' : stats?.resolvedIncidents ?? 0}
            </div>
          </div>

          <div className="col-span-2 sm:col-span-1 surface-card surface-card-interactive p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs text-ink-secondary">Avg resolution</span>
              <Clock className="w-4 h-4 text-brand-navy" />
            </div>
            <div className="font-mono text-xl font-semibold text-brand-navy">
              {loading ? '—' : formatDuration(stats?.avgResolutionMinutes)}
            </div>
          </div>
        </section>

        {/* OVERVIEW TAB */}
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
            <section className="xl:col-span-7 min-w-0 surface-card overflow-hidden">
              <div className="px-4 py-3.5 bg-brand-blue-tint border-b border-enterprise-border flex items-center justify-between">
                <h2 className="text-sm font-semibold text-brand-navy">Priority Active Queue</h2>
                <button
                  type="button"
                  onClick={() => setSearchParams({ tab: 'incidents' })}
                  className="text-xs font-semibold text-brand-blue hover:text-brand-navy"
                >
                  Manage all →
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-surface-warm border-b border-enterprise-border">
                    <tr>
                      <th className="px-3 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                        Incident &amp; Locality
                      </th>
                      <th className="px-3 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                        Priority
                      </th>
                      <th className="px-3 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                        Status
                      </th>
                      <th className="px-3 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-ink-secondary text-right">
                        Manage
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-enterprise-border">
                    {incidents.slice(0, 6).map((inc) => (
                      <tr key={inc._id} className="hover:bg-surface-warm transition-colors">
                        <td className="px-3 py-2.5">
                          <div className="font-mono font-medium text-brand-blue whitespace-nowrap">
                            {inc.incidentId}
                          </div>
                          <div className="text-[11px] font-semibold text-ink-primary whitespace-nowrap">
                            {inc.locality}
                          </div>
                        </td>
                        <td className="px-3 py-2.5">
                          <PriorityBadge priority={inc.priority} />
                        </td>
                        <td className="px-3 py-2.5">
                          <StatusBadge status={inc.status} />
                        </td>
                        <td className="px-3 py-2.5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openProgressModal(inc)}
                            className="px-2.5 py-1 rounded-md border border-enterprise-border bg-surface-main text-brand-navy font-medium hover:border-brand-navy"
                          >
                            Update
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="xl:col-span-5 min-w-0 surface-card p-5 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-enterprise-border">
                <h2 className="text-sm font-semibold text-brand-navy">Recent Platform Activity</h2>
                <span className="font-mono text-[11px] text-ink-secondary">Latest 12 logs</span>
              </div>
              <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                {recentActivity.map((act) => (
                  <div
                    key={act._id}
                    className="p-3.5 rounded-lg bg-surface-warm border border-enterprise-border text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-brand-navy">{act.title}</span>
                      <span className="font-mono text-[11px] text-ink-secondary">
                        {formatDateTime(act.createdAt)}
                      </span>
                    </div>
                    <p className="text-ink-secondary leading-relaxed">{act.description}</p>
                    <div className="text-[11px] font-mono text-brand-blue pt-0.5">
                      {act.incident?.incidentId} • {act.authorName} ({act.authorRole})
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* INCIDENTS MANAGEMENT TAB */}
        {activeTab === 'incidents' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
              <div className="xl:col-span-7 surface-card p-3.5 flex flex-wrap items-center gap-2.5">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-4 h-4 text-ink-secondary absolute left-3 top-2.5 pointer-events-none" />
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setIncidentPage(1);
                    }}
                    placeholder="Search incident ID, locality, address..."
                    className="w-full pl-9 pr-3 py-2 rounded-md bg-surface-warm border border-enterprise-border text-xs focus:outline-none focus:border-brand-blue"
                  />
                </div>
                <select
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setIncidentPage(1);
                  }}
                  className="px-3 py-2 rounded-md bg-surface-main border border-enterprise-border text-xs focus:outline-none focus:border-brand-blue"
                >
                  <option value="all">All statuses</option>
                  {INCIDENT_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <form
                onSubmit={handleMergeIncidents}
                className="xl:col-span-5 rounded-lg bg-brand-blue-soft border border-enterprise-border p-3.5 flex flex-wrap items-center gap-2 text-xs"
              >
                <GitMerge className="w-4 h-4 text-brand-navy shrink-0" />
                <select
                  aria-label="Duplicate source incident"
                  value={mergeSourceId}
                  onChange={(e) => setMergeSourceId(e.target.value)}
                  className="flex-1 min-w-[120px] px-2.5 py-2 rounded-md bg-surface-main border border-enterprise-border"
                >
                  <option value="">Duplicate source...</option>
                  {incidents.map((inc) => (
                    <option key={inc._id} value={inc._id}>
                      {inc.incidentId} ({inc.locality})
                    </option>
                  ))}
                </select>
                <span className="font-mono text-ink-secondary">→</span>
                <select
                  aria-label="Target incident"
                  value={mergeTargetId}
                  onChange={(e) => setMergeTargetId(e.target.value)}
                  className="flex-1 min-w-[120px] px-2.5 py-2 rounded-md bg-surface-main border border-enterprise-border"
                >
                  <option value="">Target incident...</option>
                  {incidents.map((inc) => (
                    <option key={inc._id} value={inc._id}>
                      {inc.incidentId} ({inc.locality})
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  className="px-3.5 py-2 rounded-md bg-brand-navy text-white font-medium hover:bg-brand-blue transition-colors"
                >
                  Merge
                </button>
              </form>
            </div>

            <div className="surface-card overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[960px] text-xs">
                <thead className="bg-brand-blue-tint border-b border-enterprise-border">
                  <tr>
                    <th className="px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                      Incident ID
                    </th>
                    <th className="px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                      Locality
                    </th>
                    <th className="px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                      Category
                    </th>
                    <th className="px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                      Reports / Confirms
                    </th>
                    <th className="px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                      Assign Staff
                    </th>
                    <th className="px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                      Status
                    </th>
                    <th className="px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-ink-secondary text-right">
                      Controls
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-enterprise-border">
                  {pagedIncidents.map((inc) => (
                    <tr key={inc._id} className="hover:bg-surface-warm transition-colors">
                      <td className="px-5 py-3.5 font-mono font-medium text-brand-blue">
                        {inc.incidentId}
                        {inc.isVerified && (
                          <span className="ml-1.5 text-[10px] text-forest-success">✓ Verified</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-ink-primary">{inc.locality}</td>
                      <td className="px-5 py-3.5 text-ink-secondary">{inc.category}</td>
                      <td className="px-5 py-3.5 font-mono">
                        {inc.reports?.length || 0} / {inc.confirmations?.length || 0}
                      </td>
                      <td className="px-5 py-3.5">
                        <select
                          aria-label={`Assign staff for ${inc.incidentId}`}
                          value={inc.assignedStaff?._id || ''}
                          onChange={(e) => handleAssignStaff(inc._id, e.target.value)}
                          className="px-2.5 py-1.5 rounded-md border border-enterprise-border bg-surface-main text-xs"
                        >
                          <option value="">Unassigned</option>
                          {fieldStaffList.map((staff) => (
                            <option key={staff._id} value={staff._id}>
                              {staff.name} ({staff.unitCode || 'Staff'})
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge status={inc.status} />
                      </td>
                      <td className="px-5 py-3.5 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => openProgressModal(inc)}
                          className="px-2.5 py-1 rounded-md border border-enterprise-border bg-surface-main font-medium text-brand-navy hover:border-brand-navy"
                        >
                          Publish Update
                        </button>
                        <Link
                          to={`/incidents/${inc._id}`}
                          className="text-ink-secondary hover:text-brand-navy font-medium"
                        >
                          Detail
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {totalIncidentPages > 1 && (
                <div className="px-5 py-3 bg-surface-warm border-t border-enterprise-border flex items-center justify-between text-xs">
                  <span className="text-ink-secondary">
                    Page {incidentPage} of {totalIncidentPages} ({filteredIncidents.length} total)
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={incidentPage <= 1}
                      onClick={() => setIncidentPage((p) => p - 1)}
                      className="px-3 py-1 rounded border border-enterprise-border bg-surface-main disabled:opacity-50"
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      disabled={incidentPage >= totalIncidentPages}
                      onClick={() => setIncidentPage((p) => p + 1)}
                      className="px-3 py-1 rounded border border-enterprise-border bg-surface-main disabled:opacity-50"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* REPORTS TAB */}
        {activeTab === 'reports' && (
          <div className="surface-card overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[820px] text-xs">
              <thead className="bg-brand-blue-tint border-b border-enterprise-border">
                <tr>
                  <th className="px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                    Report ID
                  </th>
                  <th className="px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                    Resident
                  </th>
                  <th className="px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                    Category
                  </th>
                  <th className="px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                    Locality
                  </th>
                  <th className="px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                    Linked Incident
                  </th>
                  <th className="px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                    Verification
                  </th>
                  <th className="px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-ink-secondary text-right">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-enterprise-border">
                {pagedReports.map((rpt) => (
                  <tr key={rpt._id} className="hover:bg-surface-warm transition-colors">
                    <td className="px-5 py-3.5 font-mono font-medium text-brand-blue">
                      {rpt.reportId}
                    </td>
                    <td className="px-5 py-3.5 font-medium text-ink-primary">
                      {rpt.submittedBy?.name || '—'}
                    </td>
                    <td className="px-5 py-3.5 text-ink-secondary">{rpt.category}</td>
                    <td className="px-5 py-3.5 text-ink-secondary">{rpt.locality}</td>
                    <td className="px-5 py-3.5 font-mono">{rpt.incident?.incidentId || '—'}</td>
                    <td className="px-5 py-3.5">
                      {rpt.isVerified ? (
                        <span className="inline-flex items-center gap-1 text-forest-success font-medium">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Verified
                        </span>
                      ) : (
                        <span className="text-muted-amber font-medium">Pending review</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      {!rpt.isVerified && (
                        <button
                          type="button"
                          onClick={() => handleVerifyReport(rpt._id)}
                          className="px-3 py-1.5 rounded-md bg-brand-navy text-white text-[11px] font-medium hover:bg-brand-blue transition-colors"
                        >
                          Verify Report
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {totalReportPages > 1 && (
              <div className="px-5 py-3 bg-surface-warm border-t border-enterprise-border flex items-center justify-between text-xs">
                <span className="text-ink-secondary">
                  Page {reportPage} of {totalReportPages} ({reports.length} total)
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={reportPage <= 1}
                    onClick={() => setReportPage((p) => p - 1)}
                    className="px-3 py-1 rounded border border-enterprise-border bg-surface-main disabled:opacity-50"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={reportPage >= totalReportPages}
                    onClick={() => setReportPage((p) => p + 1)}
                    className="px-3 py-1 rounded border border-enterprise-border bg-surface-main disabled:opacity-50"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* USERS & STAFF TAB */}
        {activeTab === 'users' && (
          <div className="surface-card overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[760px] text-xs">
              <thead className="bg-brand-blue-tint border-b border-enterprise-border">
                <tr>
                  <th className="px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                    Name
                  </th>
                  <th className="px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                    Email
                  </th>
                  <th className="px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                    Role
                  </th>
                  <th className="px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                    Locality
                  </th>
                  <th className="px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                    Status
                  </th>
                  <th className="px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-ink-secondary text-right">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-enterprise-border">
                {users.map((u) => (
                  <tr key={u._id} className="hover:bg-surface-warm transition-colors">
                    <td className="px-5 py-3.5 font-semibold text-ink-primary">
                      {u.name} {u.unitCode ? `(${u.unitCode})` : ''}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-ink-secondary">{u.email}</td>
                    <td className="px-5 py-3.5 font-mono text-brand-blue">{u.role}</td>
                    <td className="px-5 py-3.5 text-ink-secondary">
                      {u.locality}, {u.city}
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`font-mono font-medium ${
                          u.isActive ? 'text-forest-success' : 'text-restrained-red'
                        }`}
                      >
                        {u.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleToggleUserActive(u)}
                        className="px-3 py-1 rounded-md border border-enterprise-border bg-surface-main hover:border-brand-navy text-[11px] font-medium"
                      >
                        {u.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* ANALYTICS TAB (Recharts with Restrained Enterprise Palette) */}
        {activeTab === 'analytics' && analytics && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <section className="surface-card p-5">
              <h2 className="text-sm font-semibold text-brand-navy mb-4">
                Outage Reports &amp; Resolutions (Last 7 Days)
              </h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.reportsOverTime}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E6E9ED" />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#687386' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#687386' }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        borderColor: '#E6E9ED',
                        borderRadius: '6px',
                        fontSize: '12px'
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar dataKey="reports" name="Reports" fill="#315F91" radius={[3, 3, 0, 0]} isAnimationActive={false} />
                    <Bar dataKey="resolved" name="Resolved" fill="#477B65" radius={[3, 3, 0, 0]} isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="surface-card p-5">
              <h2 className="text-sm font-semibold text-brand-navy mb-4">
                Locality-wise Incidents
              </h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.byLocality}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E6E9ED" />
                    <XAxis dataKey="locality" interval={0} tick={{ fontSize: 10, fill: '#687386' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#687386' }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        borderColor: '#E6E9ED',
                        borderRadius: '6px',
                        fontSize: '12px'
                      }}
                    />
                    <Bar dataKey="count" name="Incidents" fill="#B68A42" radius={[3, 3, 0, 0]} isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="surface-card p-5">
              <h2 className="text-sm font-semibold text-brand-navy mb-4">
                Issue Category Distribution
              </h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.byCategory} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="#E6E9ED" />
                    <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#687386' }} />
                    <YAxis
                      dataKey="category"
                      type="category"
                      width={150}
                      tick={{ fontSize: 10, fill: '#202733' }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        borderColor: '#E6E9ED',
                        borderRadius: '6px',
                        fontSize: '12px'
                      }}
                    />
                    <Bar dataKey="count" name="Count" fill="#20364D" radius={[0, 3, 3, 0]} isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="surface-card p-5">
              <h2 className="text-sm font-semibold text-brand-navy mb-4">
                Resolved vs Active Incidents &amp; Duration Trends
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={analytics.statusSplit}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={70}
                        label
                        isAnimationActive={false}
                      >
                        {analytics.statusSplit.map((entry, idx) => (
                          <Cell
                            key={entry.name}
                            fill={idx === 0 ? '#B94C48' : '#477B65'}
                          />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics.durationTrends}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E6E9ED" />
                      <XAxis dataKey="incidentId" tick={{ fontSize: 10, fill: '#687386' }} />
                      <YAxis tick={{ fontSize: 10, fill: '#687386' }} />
                      <Tooltip />
                      <Bar
                        dataKey="minutes"
                        name="Duration (min)"
                        fill="#315F91"
                        radius={[3, 3, 0, 0]}
                        isAnimationActive={false}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* Modal for Updating Incident Status & Publishing Progress */}
        {editingIncident && (
          <div className="fixed inset-0 z-50 bg-brand-navy/35 backdrop-blur-[1px] flex items-center justify-center p-4">
            <div className="bg-surface-main border border-enterprise-border rounded-xl shadow-elevated max-w-md w-full p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-enterprise-border pb-3">
                <div>
                  <span className="font-mono text-xs text-brand-blue">
                    {editingIncident.incidentId}
                  </span>
                  <h3 className="text-base font-semibold text-brand-navy">
                    Update Status &amp; Publish Progress
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingIncident(null)}
                  className="text-xs text-ink-secondary hover:text-brand-navy"
                >
                  Close
                </button>
              </div>

              <form onSubmit={handleSaveProgress} className="space-y-3.5 text-xs">
                <div>
                  <label className="block font-medium text-ink-secondary mb-1">Status</label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value)}
                    className="w-full px-3 py-2 rounded-md border border-enterprise-border bg-surface-main"
                  >
                    {INCIDENT_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-medium text-ink-secondary mb-1">
                    Estimated restoration time (labelled as estimate)
                  </label>
                  <input
                    type="text"
                    value={editEta}
                    onChange={(e) => setEditEta(e.target.value)}
                    placeholder="e.g. Today, 06:30 PM (Estimate)"
                    className="w-full px-3 py-2 rounded-md border border-enterprise-border"
                  />
                </div>

                <div>
                  <label className="block font-medium text-ink-secondary mb-1">Update title</label>
                  <input
                    type="text"
                    value={editNoteTitle}
                    onChange={(e) => setEditNoteTitle(e.target.value)}
                    placeholder="e.g. Transformer crew dispatched"
                    className="w-full px-3 py-2 rounded-md border border-enterprise-border"
                  />
                </div>

                <div>
                  <label className="block font-medium text-ink-secondary mb-1">
                    Progress details
                  </label>
                  <textarea
                    rows={3}
                    value={editNoteDesc}
                    onChange={(e) => setEditNoteDesc(e.target.value)}
                    placeholder="Describe verification or restoration progress..."
                    className="w-full px-3 py-2 rounded-md border border-enterprise-border"
                  />
                </div>

                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingIncident(null)}
                    className="px-4 py-2 rounded-md border border-enterprise-border text-ink-primary"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-md bg-brand-navy text-white font-medium hover:bg-brand-blue transition-colors"
                  >
                    Save Update
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
