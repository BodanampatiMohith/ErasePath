import { ArrowRight, ArrowUpRight, Check, ChevronRight, CircleDashed, Database, Fingerprint, GitFork, LockKeyhole, Plus, ScanSearch, ShieldCheck, Sparkles, Workflow } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { PageHeading } from '../../components/ui/PageHeading';
import { SectionTitle } from '../../components/ui/SectionTitle';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { demoRelations, demoTables } from '../../domain/demoData';
import { api } from '../../services/api';

interface ApiSource { id: number; name: string; host: string | null; port: number | null; databaseName: string | null; }
interface ApiTable { id: number; tableName: string; columnCount: number; piiCount: number; }
interface ApiRelation { id: number; type: string; approved: boolean; }
interface ApiRequest { id: number; subjectIdentifier: string; status: string; createdAt: string; }

function statusTone(s: string): 'success' | 'warning' | 'violet' | 'neutral' {
  if (s === 'COMPLETED') return 'success';
  if (['PENDING', 'PENDING_APPROVAL'].includes(s)) return 'warning';
  if (['APPROVED', 'PLAN_READY', 'RUNNING'].includes(s)) return 'violet';
  return 'neutral';
}
function statusLabel(s: string) {
  const map: Record<string, string> = {
    PENDING: 'Pending', ANALYZING: 'Analyzing', PLAN_READY: 'Plan ready',
    PENDING_APPROVAL: 'Awaiting approval', APPROVED: 'Approved', RUNNING: 'Running',
    COMPLETED: 'Verified', FAILED: 'Failed',
  };
  return map[s] ?? s;
}

export function DashboardPage() {
  const { data: sourcesData } = useQuery<{ sources: ApiSource[] }>({
    queryKey: ['sources'], queryFn: () => api.get('/sources').then((r) => r.data), retry: false,
  });
  const sources = sourcesData?.sources ?? [];
  const firstSource = sources[0];

  const { data: tablesData } = useQuery<{ tables: ApiTable[] }>({
    queryKey: ['tables', firstSource?.id],
    queryFn: () => api.get(`/sources/${firstSource!.id}/tables`).then((r) => r.data),
    enabled: !!firstSource?.id,
    retry: false,
  });
  const { data: relationsData } = useQuery<{ relations: ApiRelation[] }>({
    queryKey: ['relations', firstSource?.id],
    queryFn: () => api.get(`/sources/${firstSource!.id}/relations`).then((r) => r.data),
    enabled: !!firstSource?.id,
    retry: false,
  });
  const { data: requestsData } = useQuery<{ requests: ApiRequest[] }>({
    queryKey: ['requests'], queryFn: () => api.get('/requests').then((r) => r.data),
    refetchInterval: 10_000, retry: false,
  });

  // Prefer live API data, fall back to demo fixtures
  const liveMode = !!tablesData;
  const tables = tablesData?.tables;
  const relations = relationsData?.relations;
  const requests = requestsData?.requests ?? [];

  const tableCount = tables ? tables.length : demoTables.length;
  const columnCount = tables
    ? tables.reduce((n, t) => n + t.columnCount, 0)
    : demoTables.reduce((n, t) => n + t.columns.length, 0);
  const piiCount = tables
    ? tables.reduce((n, t) => n + t.piiCount, 0)
    : demoTables.reduce((n, t) => n + t.columns.filter((c) => c.pii).length, 0);
  const relationCount = relations ? relations.length : demoRelations.length;
  const pendingRelations = relations
    ? relations.filter((r) => !r.approved).length
    : demoRelations.filter((r) => r.type === 'INFERRED').length;
  const fkCount = relations
    ? relations.filter((r) => r.type === 'FOREIGN_KEY').length
    : demoRelations.filter((r) => r.type === 'FOREIGN_KEY').length;

  // Lifecycle stages: computed from real data when available
  const hasScans = liveMode && tableCount > 0;
  const hasRequests = requests.length > 0;
  const hasApproved = requests.some((r) => ['APPROVED', 'RUNNING', 'COMPLETED'].includes(r.status));
  const hasExecuted = requests.some((r) => ['RUNNING', 'COMPLETED'].includes(r.status));
  const hasVerified = requests.some((r) => r.status === 'COMPLETED');

  const stages = [
    { number: '01', title: 'Discover', note: 'Schema scan', icon: ScanSearch, complete: hasScans || !liveMode },
    { number: '02', title: 'Map', note: 'Relationships', icon: GitFork, complete: hasScans || !liveMode },
    { number: '03', title: 'Plan', note: 'Policy review', icon: Workflow, complete: hasRequests },
    { number: '04', title: 'Approve', note: 'Human control', icon: ShieldCheck, complete: hasApproved },
    { number: '05', title: 'Execute', note: 'Worker queue', icon: Sparkles, complete: hasExecuted },
    { number: '06', title: 'Verify', note: 'Residual scan', icon: Fingerprint, complete: hasVerified },
  ];

  // Footprint rows: prefer API tables, fall back to demo
  const footprintRows = tables
    ? tables.slice(0, 5).map((t) => ({
        id: String(t.id), name: t.tableName, colCount: t.columnCount, piiCount: t.piiCount,
      }))
    : demoTables.slice(0, 5).map((t) => ({
        id: t.id, name: t.name,
        colCount: t.columns.length,
        piiCount: t.columns.filter((c) => c.pii).length,
      }));

  const sourceLabel = firstSource
    ? `${firstSource.host}:${firstSource.port}`
    : 'localhost:3308';
  const dbLabel = firstSource?.databaseName ?? 'erasepath_demo';

  return (
    <div className="page-stack dashboard-page">
      <PageHeading
        eyebrow="CONTROL PLANE"
        title={<>Map the footprint.<br /><span>Make erasure provable.</span></>}
        description="Live view of your registered MySQL source. Execution stays behind explicit human approval."
        action={<Link className="button button-primary" to="/requests"><Plus size={16} /> New erasure request</Link>}
      />

      <section className="snapshot-strip glass-panel" aria-label="Source status">
        <div className="snapshot-mark">
          <span className={`status-dot ${liveMode ? 'status-dot-green' : 'status-dot-amber'}`} />
          {liveMode ? 'LIVE DATA' : 'DEMO MODE'}
        </div>
        <div className="snapshot-copy">
          <strong>{firstSource?.name ?? 'Demo MySQL'}</strong>
          <span>{sourceLabel} <i>/</i> {dbLabel}</span>
        </div>
        <div className="snapshot-divider" />
        <div className="snapshot-copy">
          <strong>Schema reference</strong>
          <span>{tableCount} tables · {columnCount} columns</span>
        </div>
        <div className="snapshot-spacer" />
        <StatusBadge tone={liveMode ? 'success' : 'warning'}>{liveMode ? 'CONNECTED' : 'DEMO DATA'}</StatusBadge>
        <Link className="icon-button snapshot-link" to="/sources" aria-label="Open data sources"><ArrowUpRight size={16} /></Link>
      </section>

      <section className="metric-grid" aria-label="Schema summary">
        <article className="metric-card glass-panel metric-card-primary">
          <div className="metric-top"><span className="metric-icon"><Database size={17} /></span><span className="metric-trend">SCHEMA</span></div>
          <div className="metric-value">{tableCount}<span>tables</span></div>
          <p>Across {sources.length || 1} registered MySQL source{sources.length !== 1 ? 's' : ''}</p>
          <div className="metric-foot"><span>{columnCount} scanned columns</span><ArrowUpRight size={14} /></div>
        </article>
        <article className="metric-card glass-panel">
          <div className="metric-top"><span className="metric-icon metric-icon-warm"><Fingerprint size={17} /></span><span className="metric-trend trend-warm">CLASSIFIED</span></div>
          <div className="metric-value">{piiCount}<span>PII fields</span></div>
          <p>Candidate personal data in schema</p>
          <div className="metric-foot"><span>Rules + ML reference</span><ChevronRight size={14} /></div>
        </article>
        <article className="metric-card glass-panel">
          <div className="metric-top"><span className="metric-icon metric-icon-blue"><GitFork size={17} /></span><span className="metric-trend trend-blue">RELATIONSHIPS</span></div>
          <div className="metric-value">{relationCount}<span>links</span></div>
          <p>{fkCount} foreign keys · {pendingRelations} inferred links</p>
          <div className="metric-foot">
            <span>{pendingRelations > 0 ? `${pendingRelations} links require review` : 'All links reviewed'}</span>
            <Link to="/map" aria-label="Review data map"><ChevronRight size={14} /></Link>
          </div>
        </article>
        <article className="metric-card glass-panel">
          <div className="metric-top"><span className="metric-icon metric-icon-green"><LockKeyhole size={17} /></span><span className="metric-trend trend-green">GUARDRAIL</span></div>
          <div className="metric-value metric-value-word">Human<span>approval</span></div>
          <p>Execution is never automatic</p>
          <div className="metric-foot"><span>Plan review required</span><Check size={14} /></div>
        </article>
      </section>

      <section className="content-grid dashboard-main-grid">
        <div className="glass-panel pipeline-panel">
          <SectionTitle title="Erasure lifecycle" subtitle="Six controlled stages from discovery to independent verification" action={<span className="panel-kicker"><CircleDashed size={13} /> GUIDE FLOW</span>} />
          <div className="stage-track" aria-label="Erasure lifecycle stages">
            {stages.map(({ number, title, note, icon: Icon, complete }, index) => (
              <div className={`stage-item ${complete ? 'stage-complete' : ''}`} key={number}>
                <div className="stage-node"><Icon size={16} /><span>{complete ? <Check size={11} /> : number}</span></div>
                {index < stages.length - 1 && <div className="stage-connector"><i style={{ width: complete ? '100%' : '0%' }} /></div>}
                <strong>{title}</strong><small>{note}</small>
              </div>
            ))}
          </div>
          <div className="pipeline-note">
            <span className="note-mark"><ShieldCheck size={16} /></span>
            <span><strong>Approval is the boundary.</strong> No target rows are changed without explicit operator sign-off.</span>
            <Link to="/requests">Review requests <ArrowRight size={14} /></Link>
          </div>
        </div>

        <div className="glass-panel activity-panel">
          <SectionTitle title="Latest requests" subtitle={requests.length ? `${requests.length} total` : 'No requests yet'} action={<Link className="text-link" to="/requests">View all <ArrowRight size={13} /></Link>} />
          <div className="request-list">
            {requests.length > 0
              ? requests.slice(0, 3).map((r, index) => (
                  <Link className="request-row" to="/requests" key={r.id}>
                    <span className={`request-icon request-icon-${index}`}><Fingerprint size={16} /></span>
                    <span className="request-detail">
                      <strong>{r.subjectIdentifier}</strong>
                      <small>ER-{r.id} <i>·</i> {new Date(r.createdAt).toLocaleDateString()}</small>
                    </span>
                    <StatusBadge tone={statusTone(r.status)}>{statusLabel(r.status)}</StatusBadge>
                  </Link>
                ))
              : <p style={{ opacity: 0.5, fontSize: '0.8rem', margin: '0.5rem 0' }}>No requests yet. Create one to get started.</p>}
          </div>
          <Link className="text-button activity-refresh" to="/requests"><Sparkles size={14} /> Open requests</Link>
        </div>
      </section>

      <section className="content-grid dashboard-lower-grid">
        <div className="glass-panel footprint-panel">
          <SectionTitle title="Data footprint" subtitle="Schema objects in target" action={<Link className="text-link" to="/map">Open map <ArrowRight size={13} /></Link>} />
          <div className="footprint-head"><span>TABLE / OBJECT</span><span>ENGINE</span><span>FIELDS</span><span>CLASSIFICATION</span></div>
          {footprintRows.map((table) => (
            <Link className="footprint-row" to="/map" key={table.id}>
              <span className="table-name"><Database size={14} />{table.name}</span>
              <span className="table-engine">MySQL 8</span>
              <span className="mono-value">{String(table.colCount).padStart(2, '0')}</span>
              <span className="classification-cell">
                <i style={{ width: `${Math.max(table.piiCount * 18, 12)}%` }} />
                <small>{table.piiCount ? `${table.piiCount} flagged` : 'No candidates'}</small>
              </span>
            </Link>
          ))}
          <Link className="footprint-more" to="/map">Explore all {tableCount} tables <ArrowRight size={14} /></Link>
        </div>

        <div className="glass-panel signal-panel">
          <SectionTitle title="Discovery signals" subtitle="Relationship topology from last scan" />
          <div className="signal-graphic" aria-hidden="true">
            <div className="signal-orbit orbit-one" /><div className="signal-orbit orbit-two" />
            <div className="signal-core"><Workflow size={21} /></div>
            <span className="signal-point point-one" /><span className="signal-point point-two" /><span className="signal-point point-three" />
          </div>
          <div className="signal-stats">
            <div><span>Declared relations</span><strong>{String(fkCount).padStart(2, '0')}</strong></div>
            <div><span>Hidden relations</span><strong className="text-violet">{String(pendingRelations).padStart(2, '0')}</strong></div>
          </div>
          {pendingRelations > 0 && (
            <div className="signal-footer">
              <span className="status-dot status-dot-amber" />
              {pendingRelations} inferred link{pendingRelations !== 1 ? 's' : ''} need review.
              <Link className="text-button" to="/map"> Review</Link>
            </div>
          )}
        </div>
      </section>

      {!liveMode && (
        <p className="demo-disclaimer">
          No live scan data found. Add a data source and run a scan to populate live metrics.
          Currently showing demo fixture values.
        </p>
      )}
    </div>
  );
}
