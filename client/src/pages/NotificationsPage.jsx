import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Bell, CheckCheck } from 'lucide-react';
import AppLayout from '../components/AppLayout';
import { useAuth } from '../context/AuthContext';
import api, { formatDateTime, getErrorMessage } from '../services/api';

export default function NotificationsPage() {
  const { refreshNotifications } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadNotifications() {
    try {
      setLoading(true);
      const res = await api.get('/notifications');
      setNotifications(res.data.notifications || []);
      await refreshNotifications();
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load notifications.'));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadNotifications();
  }, []);

  async function markAsRead(id) {
    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications((prev) =>
        prev.map((item) => (item._id === id ? { ...item, isRead: true } : item))
      );
      await refreshNotifications();
    } catch (err) {
      setError(getErrorMessage(err, 'Could not mark notification as read.'));
    }
  }

  async function markAllRead() {
    try {
      await api.patch('/notifications/read-all');
      setNotifications((prev) => prev.map((item) => ({ ...item, isRead: true })));
      await refreshNotifications();
    } catch (err) {
      setError(getErrorMessage(err, 'Could not mark all notifications as read.'));
    }
  }

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <AppLayout pageTitle="Notifications">
      <div className="p-4 sm:p-6 lg:p-8 max-w-4xl space-y-6 animate-reveal">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-enterprise-border">
          <div>
            <span className="font-mono text-[11px] uppercase tracking-wider text-brand-blue">
              Activity Alerts
            </span>
            <h1 className="text-2xl font-semibold text-brand-navy mt-0.5">Notifications</h1>
            <p className="text-xs text-ink-secondary mt-0.5">
              Updates on your reports, neighbour confirmations, and restoration progress.
            </p>
          </div>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllRead}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md border border-enterprise-border bg-surface-main text-xs font-medium text-brand-navy hover:border-brand-navy transition-colors w-fit"
            >
              <CheckCheck className="w-3.5 h-3.5 text-brand-blue" />
              <span>Mark all as read ({unreadCount})</span>
            </button>
          )}
        </div>

        {error && (
          <div className="p-3 rounded-md bg-red-soft border border-restrained-red/25 text-xs text-restrained-red">
            {error}
          </div>
        )}

        {loading ? (
          <div className="surface-card p-10 text-center text-xs text-ink-secondary">
            Loading notifications...
          </div>
        ) : notifications.length === 0 ? (
          <div className="surface-card p-12 text-center space-y-2.5">
            <div className="w-10 h-10 rounded-full bg-surface-stone mx-auto flex items-center justify-center">
              <Bell className="w-5 h-5 text-ink-muted" />
            </div>
            <div className="text-sm font-semibold text-brand-navy">No notifications yet</div>
            <p className="text-xs text-ink-secondary">
              You will be notified here when incidents you follow receive updates.
            </p>
          </div>
        ) : (
          <div className="surface-card divide-y divide-enterprise-border overflow-hidden">
            {notifications.map((item) => (
              <div
                key={item._id}
                className={`p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                  item.isRead
                    ? 'bg-surface-main'
                    : 'bg-brand-blue-tint/70 border-l-4 border-l-brand-blue'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {!item.isRead && <span className="w-2 h-2 rounded-full bg-brand-blue" />}
                    <span className="text-xs font-semibold text-brand-navy">{item.title}</span>
                    <span className="font-mono text-[11px] text-ink-secondary">
                      {formatDateTime(item.createdAt)}
                    </span>
                  </div>
                  <p className="text-xs text-ink-secondary leading-relaxed">{item.message}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {item.relatedIncident && (
                    <Link
                      to={`/incidents/${item.relatedIncident._id}`}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-enterprise-border bg-surface-main text-xs font-medium text-brand-navy hover:border-brand-navy transition-colors"
                    >
                      <span>View Incident</span>
                      <ArrowRight className="w-3 h-3" />
                    </Link>
                  )}
                  {!item.isRead && (
                    <button
                      type="button"
                      onClick={() => markAsRead(item._id)}
                      className="px-3 py-1.5 rounded-md bg-surface-stone border border-enterprise-border text-xs text-ink-secondary hover:text-ink-primary"
                    >
                      Mark read
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
