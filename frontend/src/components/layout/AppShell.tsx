import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { Activity, ArrowUpRight, Bell, CircleHelp, ClipboardCheck, Database, GitFork, LayoutDashboard, Menu, ScrollText, ShieldCheck, ShieldEllipsis, X } from 'lucide-react';
import { Brand } from './Brand';
import { api } from '../../services/api';
import { useDemoStore } from '../../features/demo/demoStore';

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

export function AppShell() {
  const location = useLocation();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const pendingRequests = useDemoStore((state) => state.requests.filter((request) => request.status === 'Awaiting approval').length);
  const health = useQuery({
    queryKey: ['api-health'],
    queryFn: async () => (await api.get<{ status: string }>('/health')).data,
    retry: false,
    refetchInterval: 30_000,
  });
  const title = pageTitles[location.pathname] ?? 'Overview';

  return (
    <div className="app-frame">
      <aside className={`sidebar ${mobileNavOpen ? 'sidebar-open' : ''}`}>
        <div className="sidebar-brand"><Brand /><button className="icon-button sidebar-close" aria-label="Close navigation" onClick={() => setMobileNavOpen(false)}><X size={17} /></button></div>
        <div className="workspace-chip"><span className="workspace-avatar">EP</span><span>Demo workspace<small>Local environment</small></span><ArrowUpRight size={14} /></div>
        <nav className="primary-nav" aria-label="Primary navigation">
          {navGroups.map((group) => (
            <section className="nav-group" key={group.label}>
              <p className="nav-caption">{group.label}</p>
              {group.links.map(({ to, label, icon: Icon }) => (
                <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => `nav-link ${isActive ? 'nav-link-active' : ''}`} onClick={() => setMobileNavOpen(false)}>
                  <Icon size={17} strokeWidth={1.8} /><span>{label}</span>
                  {label === 'Erasure Requests' && pendingRequests > 0 && <span className="nav-count">{pendingRequests}</span>}
                </NavLink>
              ))}
            </section>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="security-note"><ShieldEllipsis size={17} /><span>Control plane secured<small>Session is local only</small></span><span className="status-dot status-dot-green" /></div>
          <button className="help-link"><CircleHelp size={16} /> Documentation <ArrowUpRight size={13} /></button>
          <div className="user-profile"><div className="user-avatar">KA</div><div><strong>Kartikeya</strong><small>Administrator</small></div><button className="icon-button" aria-label="Profile menu"><Menu size={16} /></button></div>
        </div>
      </aside>
      {mobileNavOpen && <button className="mobile-scrim" aria-label="Close navigation" onClick={() => setMobileNavOpen(false)} />}
      <div className="main-column">
        <header className="topbar">
          <div className="topbar-left"><button className="icon-button mobile-menu" aria-label="Open navigation" onClick={() => setMobileNavOpen(true)}><Menu size={18} /></button><span className="breadcrumb-muted">workspace</span><span className="breadcrumb-divider">/</span><span>{title}</span></div>
          <div className="topbar-actions"><span className="environment-pill"><span className={`status-dot ${health.data ? 'status-dot-green' : ''}`} />{health.data ? 'API ONLINE' : 'DEMO MODE'}</span><button className="icon-button notification-button" aria-label="Notifications"><Bell size={17} /><i /></button><div className="topbar-avatar">KA</div></div>
        </header>
        <main className="page-content"><Outlet /></main>
        <footer className="app-footer"><span><span className="status-dot status-dot-green" /> All systems operational</span><span>ErasePath <b>0.1.0</b><i>·</i> Local demo workspace</span></footer>
      </div>
    </div>
  );
}