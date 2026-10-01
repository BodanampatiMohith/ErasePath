import { useState } from 'react';
import { ArrowRight, ArrowUpRight, Check, ChevronRight, CircleDashed, Database, Fingerprint, GitFork, LockKeyhole, Plus, ScanSearch, ShieldCheck, Sparkles, Workflow } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageHeading } from '../../components/ui/PageHeading';
import { SectionTitle } from '../../components/ui/SectionTitle';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { demoRelations, demoTables } from '../../domain/demoData';
import { useDemoStore } from '../demo/demoStore';

const stages = [
  { number: '01', title: 'Discover', note: 'Schema scan', icon: ScanSearch, complete: true },
  { number: '02', title: 'Map', note: 'Relationships', icon: GitFork, complete: true },
  { number: '03', title: 'Plan', note: 'Policy review', icon: Workflow, complete: false },
  { number: '04', title: 'Approve', note: 'Human control', icon: ShieldCheck, complete: false },
  { number: '05', title: 'Execute', note: 'Worker queue', icon: Sparkles, complete: false },
  { number: '06', title: 'Verify', note: 'Residual scan', icon: Fingerprint, complete: false },
];

export function DashboardPage() {
  const requests = useDemoStore((state) => state.requests);
  const source = useDemoStore((state) => state.sources[0]);
  const [notice, setNotice] = useState('');
  const columns = demoTables.reduce((total, table) => total + table.columns.length, 0);
  const piiFields = demoTables.reduce((total, table) => total + table.columns.filter((column) => column.pii).length, 0);
  const pendingRelations = demoRelations.filter((relation) => relation.type === 'INFERRED').length;

  return (
    <div className="page-stack dashboard-page">
      <PageHeading
        eyebrow="CONTROL PLANE / DEMO ENVIRONMENT"
        title={<>Map the footprint.<br /><span>Make erasure provable.</span></>}
        description="A controlled view of the synthetic ErasePath schema. Discovery is ready; execution stays behind explicit human approval."
        action={<Link className="button button-primary" to="/requests"><Plus size={16} /> New erasure request</Link>}
      />

      <section className="snapshot-strip glass-panel" aria-label="Demo environment status">
        <div className="snapshot-mark"><span className="status-dot status-dot-green" />LOCAL SNAPSHOT</div>
        <div className="snapshot-copy"><strong>Demo MySQL</strong><span>{source?.host} <i>/</i> {source?.databaseName}</span></div>
        <div className="snapshot-divider" />
        <div className="snapshot-copy"><strong>Schema reference</strong><span>{demoTables.length} tables · {columns} columns</span></div>
        <div className="snapshot-spacer" />
        <StatusBadge tone="warning">DEMO DATA</StatusBadge>
        <Link className="icon-button snapshot-link" to="/sources" aria-label="Open data sources"><ArrowUpRight size={16} /></Link>
      </section>

      <section className="metric-grid" aria-label="Schema summary">
        <article className="metric-card glass-panel metric-card-primary">
          <div className="metric-top"><span className="metric-icon"><Database size={17} /></span><span className="metric-trend">SCHEMA</span></div>
          <div className="metric-value">{demoTables.length}<span>tables</span></div>
          <p>Across one synthetic MySQL source</p>
          <div className="metric-foot"><span>52 scanned columns</span><ArrowUpRight size={14} /></div>
        </article>
        <article className="metric-card glass-panel">
          <div className="metric-top"><span className="metric-icon metric-icon-warm"><Fingerprint size={17} /></span><span className="metric-trend trend-warm">CLASSIFIED</span></div>
          <div className="metric-value">{piiFields}<span>PII fields</span></div>
          <p>Candidate personal data in schema</p>
          <div className="metric-foot"><span>Rules + ML reference</span><ChevronRight size={14} /></div>
        </article>
        <article className="metric-card glass-panel">
          <div className="metric-top"><span className="metric-icon metric-icon-blue"><GitFork size={17} /></span><span className="metric-trend trend-blue">RELATIONSHIPS</span></div>
          <div className="metric-value">{demoRelations.length}<span>links</span></div>
          <p>8 foreign keys · {pendingRelations} inferred links</p>
          <div className="metric-foot"><span>2 links require review</span><Link to="/map" aria-label="Review data map"><ChevronRight size={14} /></Link></div>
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
          <div className="pipeline-note"><span className="note-mark"><ShieldCheck size={16} /></span><span><strong>Approval is the boundary.</strong> No target rows are changed from this demo interface.</span><Link to="/requests">Review requests <ArrowRight size={14} /></Link></div>
        </div>

        <div className="glass-panel activity-panel">
          <SectionTitle title="Latest requests" subtitle="Synthetic examples" action={<Link className="text-link" to="/requests">View all <ArrowRight size={13} /></Link>} />
          <div className="request-list">
            {requests.slice(0, 3).map((request, index) => (
              <Link className="request-row" to="/requests" key={request.id}>
                <span className={`request-icon request-icon-${index}`}><Fingerprint size={16} /></span>
                <span className="request-detail"><strong>{request.subject}</strong><small>{request.id} <i>·</i> {request.created}</small></span>
                <StatusBadge tone={request.status === 'Verified' ? 'success' : request.status === 'Awaiting approval' ? 'warning' : 'violet'}>{request.status}</StatusBadge>
              </Link>
            ))}
          </div>
          {notice && <p className="inline-notice" role="status">{notice}</p>}
          <button className="text-button activity-refresh" onClick={() => setNotice('Showing the latest local demo requests.')}><Sparkles size={14} /> Refresh activity</button>
        </div>
      </section>

      <section className="content-grid dashboard-lower-grid">
        <div className="glass-panel footprint-panel">
          <SectionTitle title="Data footprint" subtitle="Schema objects in the demo target" action={<Link className="text-link" to="/map">Open map <ArrowRight size={13} /></Link>} />
          <div className="footprint-head"><span>TABLE / OBJECT</span><span>ENGINE</span><span>FIELDS</span><span>CLASSIFICATION</span></div>
          {demoTables.slice(0, 5).map((table) => {
            const piiCount = table.columns.filter((column) => column.pii).length;
            return <Link className="footprint-row" to="/map" key={table.id}><span className="table-name"><Database size={14} />{table.name}</span><span className="table-engine">MySQL 8</span><span className="mono-value">{table.columns.length.toString().padStart(2, '0')}</span><span className="classification-cell"><i style={{ width: `${Math.max(piiCount * 18, 12)}%` }} /><small>{piiCount ? `${piiCount} flagged` : 'No candidates'}</small></span></Link>;
          })}
          <Link className="footprint-more" to="/map">Explore all 9 tables <ArrowRight size={14} /></Link>
        </div>

        <div className="glass-panel signal-panel">
          <SectionTitle title="Discovery signals" subtitle="What the guide's scan can reveal" />
          <div className="signal-graphic" aria-hidden="true"><div className="signal-orbit orbit-one" /><div className="signal-orbit orbit-two" /><div className="signal-core"><Workflow size={21} /></div><span className="signal-point point-one" /><span className="signal-point point-two" /><span className="signal-point point-three" /></div>
          <div className="signal-stats"><div><span>Declared relations</span><strong>08</strong></div><div><span>Hidden relations</span><strong className="text-violet">02</strong></div></div>
          <div className="signal-footer"><span className="status-dot status-dot-amber" />Two inferred links are unapproved.<button className="text-button" onClick={() => setNotice('Inferred links require review in the Data Map.')}>Review</button></div>
        </div>
      </section>
      <p className="demo-disclaimer">Values shown are guide-aligned synthetic demo data. This workspace does not connect to or erase from a customer database.</p>
    </div>
  );
}