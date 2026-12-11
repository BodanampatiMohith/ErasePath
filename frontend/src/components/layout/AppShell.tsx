import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Activity, ArrowUpRight, Bell, CircleHelp, ClipboardCheck, Database, GitFork, LayoutDashboard, LogOut, Menu, ScrollText, ShieldCheck, ShieldEllipsis, X } from 'lucide-react';
import { Brand } from './Brand';
import { api } from '../../services/api';
import { useAuthStore } from '../../features/auth/authStore';

const navGroups = [
  { label: 'OVERVIEW', links: [{ to: '/', label: 'Dashboard', icon: LayoutDashboard }] },
  { label: 'DISCOVER', links: [{ to: '/sources', label: 'Data Sources', icon: Database }, { to: '/map', label: 'Data Map', icon: GitFork }] },
  { label: 'OPERATIONS', links: [{ to: '/requests', label: 'Erasure Requests', icon: ClipboardCheck }, { to: '/executions', label: 'Executions', icon: Activity }] },
  { label: 'TRUST', links: [{ to: '/verification', label: 'Verification', icon: ShieldCheck }, { to: '/audit', label: 'Audit Logs', icon: ScrollText }] },
];

const pageTitles: Record<string, string> = {
  '/': 'Overview', '/sources': 'Data Sources', '/map': 'Data Map', '/requests': 'Erasure Requests',
  '/executions': 'Executions', '/verification': 'Verification', '/audit': 'Audit Logs',
};

function initials(email: string) {
  const parts = email.split('@')[0].split(/[._-]/);
  return parts.length >= 2
    ? (parts[0][0] + parts[1][0]).toUpperCase()
    : email.slice(0, 2).toUpperCase();
}

export function AppShell() {
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const user = useAuthStore((state) => state.user);
  const isDemoMode = useAuthStore((state) => state.isDemoMode);
  const clearAuth = useAuthStore((state) => state.clearAuth);

  const { data: requestsData } = useQuery<{ requests: { status: string }[] }>({
    queryKey: ['requests'],
    queryFn: () => api.get('/requests').then((r) => r.data),
    refetchInterval: 15_000,
    retry: false,
    enabled: !isDemoMode,
  });
  const pendingCount = (requestsData?.requests ?? []).filter(
    (r) => r.status === 'PENDING_APPROVAL' || r.status === 'PLAN_READY',
  ).length;

  const health = useQuery({
    queryKey: ['api-health'],
    queryFn: async () => (await api.get<{ status: string }>('/health')).data,
    retry: false,
    refetchInterval: 30_000,
  });
  const title = pageTitles[location.pathname] ?? 'Overview';

  async function logout() {
    if (!isDemoMode) {
      try { await api.post('/auth/logout'); } catch { /* ignore */ }
    }
    clearAuth();
    navigate('/login', { replace: true });
  }

  const userInitials = user ? initials(user.email) : 'EP';
  const userLabel = user ? user.email.split('@')[0] : 'Operator';
  const roleLabel = user?.role ?? 'OPERATOR';

  return (
    <div className="app-frame">
      <aside className={`sidebar ${mobileNavOpen ? 'sidebar-open' : ''}`}>
        <div className="sidebar-brand">
          <Brand />
          <button className="icon-button sidebar-close" aria-label="Close navigation" onClick={() => setMobileNavOpen(false)}><X size={17} /></button>
        </div>
        <div className="workspace-chip">
          <span className="workspace-avatar" style={isDemoMode ? { background: 'rgba(255,180,50,0.18)', color: '#ffb432' } : undefined}>EP</span>
          <span>
            {isDemoMode ? 'Demo workspace' : 'Control plane'}
            <small>{isDemoMode ? 'Demo mode — no backend' : (user?.organizationId ? `Org #${user.organizationId}` : 'Local environment')}</small>
          </span>
          <ArrowUpRight size={14} />
        </div>
        <nav className="primary-nav" aria-label="Primary navigation">
          {navGroups.map((group) => (
            <section className="nav-group" key={group.label}>
              <p className="nav-caption">{group.label}</p>
              {group.links.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to} to={to} end={to === '/'}
                  className={({ isActive }) => `nav-link ${isActive ? 'nav-link-active' : ''}`}
                  onClick={() => setMobileNavOpen(false)}
                >
                  <Icon size={17} strokeWidth={1.8} /><span>{label}</span>
                  {label === 'Erasure Requests' && pendingCount > 0 && (
                    <span className="nav-count">{pendingCount}</span>
                  )}
                </NavLink>
              ))}
            </section>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="security-note">
            <ShieldEllipsis size={17} />
            <span>Control plane secured<small>{health.data ? 'API connected' : 'API offline'}</small></span>
            <span className={`status-dot ${health.data ? 'status-dot-green' : ''}`} />
          </div>
          <button className="help-link"><CircleHelp size={16} /> Documentation <ArrowUpRight size={13} /></button>
          <div className="user-profile">
            <div className="user-avatar">{userInitials}</div>
            <div><strong>{userLabel}</strong><small>{roleLabel}</small></div>
            <button className="icon-button" aria-label="Sign out" title="Sign out" onClick={logout}>
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      {mobileNavOpen && (
        <button className="mobile-scrim" aria-label="Close navigation" onClick={() => setMobileNavOpen(false)} />
      )}

      <div className="main-column">
        <header className="topbar">
          <div className="topbar-left">
            <button className="icon-button mobile-menu" aria-label="Open navigation" onClick={() => setMobileNavOpen(true)}><Menu size={18} /></button>
            <span className="breadcrumb-muted">workspace</span>
            <span className="breadcrumb-divider">/</span>
            <span>{title}</span>
          </div>
          <div className="topbar-actions">
            {isDemoMode ? (
              <span className="environment-pill" style={{ background: 'rgba(255,180,50,0.12)', border: '1px solid rgba(255,180,50,0.3)', color: '#ffb432' }}>
                DEMO MODE
              </span>
            ) : (
              <span className="environment-pill">
                <span className={`status-dot ${health.data ? 'status-dot-green' : ''}`} />
                {health.data ? 'API ONLINE' : 'API OFFLINE'}
              </span>
            )}
            <button className="icon-button notification-button" aria-label="Notifications">
              <Bell size={17} />
              {pendingCount > 0 && <i />}
            </button>
            <div className="topbar-avatar" title={user?.email ?? ''}>{userInitials}</div>
          </div>
        </header>
        <main className="page-content"><Outlet /></main>
        <footer className="app-footer">
          <span>
            <span className={`status-dot ${isDemoMode ? '' : 'status-dot-green'}`} />
            {isDemoMode ? 'Demo mode — fixture data only' : 'All systems operational'}
          </span>
          <span>ErasePath <b>0.1.0</b><i>·</i> {isDemoMode ? 'Demo workspace' : (user ? user.email : '')}</span>
        </footer>
      </div>
    </div>
  );
}
