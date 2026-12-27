import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Bell,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Map,
  MapPin,
  PlusCircle,
  Settings,
  ShieldCheck,
  Users,
  Wrench,
  Zap
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

function getNavItems(role) {
  if (role === 'admin') {
    return [
      { to: '/admin', label: 'Overview', icon: LayoutDashboard, tab: null },
      { to: '/admin?tab=incidents', label: 'Incidents', icon: AlertTriangle, tab: 'incidents' },
      { to: '/admin?tab=reports', label: 'Reports', icon: ClipboardList, tab: 'reports' },
      { to: '/admin?tab=users', label: 'Users & Staff', icon: Users, tab: 'users' },
      { to: '/admin?tab=analytics', label: 'Analytics', icon: BarChart3, tab: 'analytics' },
      { to: '/operations', label: 'Operations View', icon: Activity, tab: null },
      { to: '/map', label: 'Live Outage Map', icon: Map, tab: null },
      { to: '/profile', label: 'Settings', icon: Settings, tab: null }
    ];
  }

  if (role === 'field_staff') {
    return [
      { to: '/staff', label: 'Assigned Jobs', icon: Wrench, tab: null },
      { to: '/map', label: 'Live Outage Map', icon: Map, tab: null },
      { to: '/notifications', label: 'Notifications', icon: Bell, tab: null },
      { to: '/profile', label: 'Profile & Settings', icon: Settings, tab: null }
    ];
  }

  return [
    { to: '/resident', label: 'Overview', icon: LayoutDashboard, tab: null },
    { to: '/map', label: 'Live Outage Map', icon: Map, tab: null },
    { to: '/report', label: 'Report an Issue', icon: PlusCircle, tab: null },
    { to: '/my-reports', label: 'My Reports', icon: ClipboardList, tab: null },
    { to: '/notifications', label: 'Notifications', icon: Bell, tab: null },
    { to: '/profile', label: 'Profile & Settings', icon: Settings, tab: null }
  ];
}

function getInitials(name) {
  if (!name) return 'BB';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function AppLayout({ children, pageTitle }) {
  const { user, unreadCount, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const navItems = getNavItems(user?.role);
  const currentTab = new URLSearchParams(location.search).get('tab');

  function handleLogout() {
    logout();
    navigate('/login');
  }

  const roleLabel =
    user?.role === 'admin'
      ? 'Administrator'
      : user?.role === 'field_staff'
        ? `Field Staff${user.unitCode ? ` • ${user.unitCode}` : ''}`
        : 'Resident';

  return (
    <div className="min-h-screen flex flex-col bg-surface-warm text-ink-primary">
      {/* Top Enterprise Bar */}
      <header className="h-16 bg-surface-main/95 backdrop-blur-[2px] border-b border-enterprise-border px-4 sm:px-6 flex items-center justify-between gap-3 shrink-0 sticky top-0 z-30 shadow-subtle">
        <div className="flex items-center gap-3.5 min-w-0">
          <Link to="/" className="flex items-center gap-2.5 shrink-0 group">
            <img
              src="/images/bijlibuddy-logo.png"
              alt="BijliBuddy"
              className="w-9 h-9 object-contain rounded-md border border-enterprise-border bg-surface-warm p-0.5 transition-transform duration-150 group-hover:scale-[1.02]"
            />
            <div className="flex flex-col">
              <span className="text-sm font-semibold tracking-tight text-brand-navy leading-none">
                BijliBuddy
              </span>
              <span className="text-[11px] text-ink-secondary leading-none mt-1">
                Community Grid Monitor
              </span>
            </div>
          </Link>

          {pageTitle && (
            <div className="hidden md:flex items-center gap-2.5 pl-3.5 border-l border-enterprise-border">
              <span className="text-xs font-medium text-ink-secondary uppercase tracking-wider">
                Workspace
              </span>
              <span className="text-ink-muted">/</span>
              <span className="text-sm font-semibold text-ink-primary truncate">{pageTitle}</span>
            </div>
          )}

          {user && (
            <div className="hidden xl:flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-blue-tint border border-brand-blue/15 text-xs text-ink-secondary">
              <MapPin className="w-3.5 h-3.5 text-brand-blue" />
              <span>{user.city}</span>
              <span className="text-ink-muted">•</span>
              <span className="text-brand-navy font-medium">{user.locality}</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {user?.role === 'resident' && (
            <Link
              to="/report"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-brand-navy text-white text-xs font-medium shadow-subtle hover:bg-brand-blue transition-colors duration-150"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Report Issue</span>
            </Link>
          )}

          {user && (
            <Link
              to="/notifications"
              aria-label="Notifications"
              className="relative w-9 h-9 rounded-md bg-surface-warm border border-enterprise-border flex items-center justify-center text-ink-secondary hover:text-brand-navy hover:border-enterprise-border-strong transition-colors duration-150"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-restrained-red text-white font-mono text-[10px] font-medium flex items-center justify-center shadow-subtle">
                  {unreadCount}
                </span>
              )}
            </Link>
          )}

          {user ? (
            <div className="flex items-center gap-2.5 pl-3 border-l border-enterprise-border">
              <div className="w-8 h-8 rounded-md bg-brand-blue-soft border border-brand-blue/20 flex items-center justify-center font-mono text-xs text-brand-navy font-semibold">
                {getInitials(user.name)}
              </div>
              <div className="hidden sm:flex flex-col leading-tight">
                <span className="text-xs font-semibold text-ink-primary">{user.name}</span>
                <span className="text-[11px] text-ink-secondary">{roleLabel}</span>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                title="Logout"
                className="ml-1 p-2 rounded-md border border-enterprise-border bg-surface-main text-ink-secondary hover:text-restrained-red hover:bg-red-soft hover:border-restrained-red/25 transition-colors duration-150"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              className="px-3.5 py-2 rounded-md border border-enterprise-border text-xs font-medium text-ink-primary hover:bg-surface-warm"
            >
              Sign in
            </Link>
          )}
        </div>
      </header>

      <div className="flex-1 flex flex-col lg:flex-row">
        {user && (
          <aside className="w-full lg:w-60 bg-surface-main border-b lg:border-b-0 lg:border-r border-enterprise-border flex flex-col shrink-0">
            <div className="px-4 pt-4 pb-2 hidden lg:block">
              <span className="text-[10px] font-semibold uppercase tracking-widest text-ink-muted">
                Navigation
              </span>
            </div>
            <nav
              className="px-3 py-2.5 lg:py-1 flex lg:flex-col gap-1 overflow-x-auto"
              aria-label="Workspace navigation"
            >
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/admin' || item.to === '/resident' || item.to === '/staff'}
                    className={({ isActive }) => {
                      let active = isActive;
                      if (item.to === '/admin') {
                        active = location.pathname === '/admin' && !currentTab;
                      } else if (item.tab) {
                        active = location.pathname === '/admin' && currentTab === item.tab;
                      }

                      return `flex items-center gap-2.5 px-3 py-2.5 rounded-md text-xs font-medium shrink-0 transition-all duration-150 ${
                        active
                          ? 'bg-brand-blue-tint border border-brand-blue/20 text-brand-navy font-semibold shadow-subtle'
                          : 'border border-transparent text-ink-secondary hover:bg-surface-warm hover:text-ink-primary'
                      }`;
                    }}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>

            <div className="hidden lg:block mt-auto p-3.5 m-3 rounded-lg bg-surface-stone border border-enterprise-border text-[11px] text-ink-secondary space-y-1.5">
              <div className="flex items-center gap-1.5 font-semibold text-brand-navy">
                <ShieldCheck className="w-3.5 h-3.5 text-forest-success" />
                <span>Data Transparency</span>
              </div>
              <p className="leading-relaxed">
                Statuses reflect community reports and field team updates—not official utility smart
                meters.
              </p>
            </div>
          </aside>
        )}

        <main className="flex-1 min-w-0 bg-surface-warm">{children}</main>
      </div>
    </div>
  );
}
