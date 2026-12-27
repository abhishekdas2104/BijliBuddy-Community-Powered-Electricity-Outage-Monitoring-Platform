import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ClipboardList, PlusCircle, Search } from 'lucide-react';
import AppLayout from '../components/AppLayout';
import { StatusBadge } from '../components/StatusBadge';
import api, { formatDateTime, getErrorMessage } from '../services/api';

export default function MyReportsPage() {
  const [reports, setReports] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadReports() {
      try {
        setLoading(true);
        const res = await api.get('/reports/my');
        setReports(res.data.reports || []);
      } catch (err) {
        setError(getErrorMessage(err, 'Unable to load your submitted reports.'));
      } finally {
        setLoading(false);
      }
    }
    loadReports();
  }, []);

  const filteredReports = reports.filter((rpt) => {
    const incidentStatus = rpt.incident?.status || 'Reported';
    if (statusFilter !== 'all' && incidentStatus !== statusFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      const text = `${rpt.reportId} ${rpt.category} ${rpt.locality} ${
        rpt.incident?.incidentId || ''
      }`.toLowerCase();
      if (!text.includes(q)) return false;
    }
    return true;
  });

  return (
    <AppLayout pageTitle="My Submitted Reports">
      <div className="p-4 sm:p-6 lg:p-8 max-w-6xl space-y-6 animate-reveal">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-enterprise-border">
          <div>
            <span className="font-mono text-[11px] uppercase tracking-wider text-brand-blue">
              Submission History
            </span>
            <h1 className="text-2xl font-semibold text-brand-navy mt-0.5">My Reports</h1>
            <p className="text-xs text-ink-secondary mt-0.5">
              Track your submitted electricity issue reports and their associated community
              incidents.
            </p>
          </div>
          <Link
            to="/report"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-brand-navy text-white text-xs font-medium hover:bg-brand-blue transition-colors w-fit"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>Submit New Report</span>
          </Link>
        </div>

        {error && (
          <div className="p-3 rounded-md bg-red-soft border border-restrained-red/25 text-xs text-restrained-red">
            {error}
          </div>
        )}

        {/* Search & Filter Toolbar */}
        <div className="surface-card p-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-ink-secondary absolute left-3 top-2.5 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search report ID, locality, incident..."
              className="w-full pl-9 pr-3 py-2 rounded-md bg-surface-warm border border-enterprise-border text-xs focus:outline-none focus:border-brand-blue"
            />
          </div>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-md bg-surface-main border border-enterprise-border text-xs focus:outline-none focus:border-brand-blue"
          >
            <option value="all">All statuses</option>
            <option value="Reported">Reported</option>
            <option value="Community Confirmed">Community Confirmed</option>
            <option value="Under Investigation">Under Investigation</option>
            <option value="Work in Progress">Work in Progress</option>
            <option value="Resolved">Resolved</option>
          </select>
        </div>

        {/* Reports Table */}
        <div className="surface-card overflow-x-auto">
          {loading ? (
            <div className="p-10 text-center text-xs text-ink-secondary">Loading reports...</div>
          ) : filteredReports.length === 0 ? (
            <div className="p-12 text-center space-y-2.5">
              <div className="w-10 h-10 rounded-full bg-surface-stone mx-auto flex items-center justify-center">
                <ClipboardList className="w-5 h-5 text-ink-muted" />
              </div>
              <div className="text-sm font-semibold text-brand-navy">No reports found</div>
              <p className="text-xs text-ink-secondary max-w-sm mx-auto">
                {reports.length === 0
                  ? 'You have not submitted any electricity issue reports yet.'
                  : 'Try clearing your search or status filter.'}
              </p>
              {reports.length === 0 && (
                <Link
                  to="/report"
                  className="inline-block mt-2 px-4 py-2 rounded-md bg-brand-navy text-white text-xs font-medium"
                >
                  Report an Issue
                </Link>
              )}
            </div>
          ) : (
            <table className="w-full text-left border-collapse min-w-[740px]">
              <thead className="bg-brand-blue-tint border-b border-enterprise-border">
                <tr>
                  <th className="px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                    Report ID
                  </th>
                  <th className="px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                    Issue type
                  </th>
                  <th className="px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                    Locality
                  </th>
                  <th className="px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                    Submitted
                  </th>
                  <th className="px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                    Associated incident
                  </th>
                  <th className="px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                    Status
                  </th>
                  <th className="px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-ink-secondary text-right">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-enterprise-border text-xs">
                {filteredReports.map((rpt) => (
                  <tr key={rpt._id} className="hover:bg-surface-warm transition-colors">
                    <td className="px-5 py-3.5 font-mono font-medium text-brand-blue">
                      {rpt.reportId}
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-ink-primary">{rpt.category}</td>
                    <td className="px-5 py-3.5 text-ink-secondary">{rpt.locality}</td>
                    <td className="px-5 py-3.5 text-ink-secondary">
                      {formatDateTime(rpt.createdAt)}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-ink-primary">
                      {rpt.incident?.incidentId || '—'}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={rpt.incident?.status || 'Reported'} />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      {rpt.incident ? (
                        <Link
                          to={`/incidents/${rpt.incident._id}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-enterprise-border bg-surface-main text-xs font-medium text-brand-navy hover:border-brand-navy transition-colors"
                        >
                          <span>View details</span>
                          <ArrowRight className="w-3 h-3" />
                        </Link>
                      ) : (
                        '—'
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
