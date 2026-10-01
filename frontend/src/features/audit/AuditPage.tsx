import { ArrowDownToLine, Fingerprint, Hash, LockKeyhole, ScrollText, ShieldCheck } from 'lucide-react';
import { PageHeading } from '../../components/ui/PageHeading';
import { StatusBadge } from '../../components/ui/StatusBadge';

export function AuditPage() {
  return (
    <div className="page-stack">
      <PageHeading eyebrow="TRUST / IMMUTABLE HISTORY" title="Audit Logs" description="Review who requested, approved, and acted on each erasure. The serialized audit chain is not implemented yet." action={<button className="button button-secondary" disabled title="Audit storage is not connected"><ArrowDownToLine size={15} /> Export log</button>} />
      <section className="audit-overview"><div className="glass-panel audit-stat"><span className="audit-stat-icon"><Hash size={17} /></span><span><small>CHAIN STATUS</small><strong>Not initialized</strong><StatusBadge tone="warning">NO EVENTS</StatusBadge></span></div><div className="glass-panel audit-stat"><span className="audit-stat-icon audit-stat-green"><LockKeyhole size={17} /></span><span><small>APPEND MODEL</small><strong>Per-organization lock</strong><StatusBadge tone="neutral">GUIDE DESIGN</StatusBadge></span></div><div className="glass-panel audit-stat"><span className="audit-stat-icon audit-stat-violet"><Fingerprint size={17} /></span><span><small>EVENT REDACTION</small><strong>Raw identifiers excluded</strong><StatusBadge tone="neutral">REQUIRED</StatusBadge></span></div></section>
      <section className="glass-panel audit-log-panel"><div className="section-title-row"><div><h2>Event ledger</h2><p>Chain verification requires persisted event hashes and an append lock</p></div><span className="panel-kicker"><ScrollText size={13} /> AUDIT TRAIL</span></div><div className="audit-empty"><div className="audit-empty-seal"><ShieldCheck size={24} /></div><strong>No audit events to display</strong><p>Events will populate after authenticated API actions are connected.</p></div></section>
      <div className="security-callout glass-panel"><span className="callout-icon"><LockKeyhole size={18} /></span><div><strong>Audit integrity cannot be simulated.</strong><p>The guide requires appends inside a transaction with a row lock per organization to prevent concurrent chain forks.</p></div></div>
      <p className="demo-disclaimer">No events are stored by this prototype. The empty ledger is intentional and avoids presenting fabricated evidence.</p>
    </div>
  );
}