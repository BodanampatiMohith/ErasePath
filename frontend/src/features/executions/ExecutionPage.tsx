import { useState } from 'react';
import { CircleAlert, Clock3, Database, Fingerprint, LockKeyhole, Play, ShieldCheck, Workflow } from 'lucide-react';
import { PageHeading } from '../../components/ui/PageHeading';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useDemoStore } from '../demo/demoStore';

const previewSteps = [
  { action: 'DELETE', table: 'sessions', field: 'user_id', reason: 'Remove active authentication sessions first', risk: 'LOW' },
  { action: 'DELETE', table: 'support_tickets', field: 'customer_email', reason: 'Approved inferred relation · subject email match', risk: 'MEDIUM' },
  { action: 'ANONYMIZE', table: 'users', field: 'email, phone, full_name', reason: 'Direct subject record; retain non-identifying account history', risk: 'HIGH' },
  { action: 'RETAIN', table: 'invoices', field: 'billed_to_name', reason: 'Financial record retention policy; anonymize conflicting parent', risk: 'REVIEW' },
];

export function ExecutionPage() {
  const [preview, setPreview] = useState(false);
  const approvedRequest = useDemoStore((state) => state.requests.find((request) => request.status === 'Approved'));

  return (
    <div className="page-stack">
      <PageHeading eyebrow="OPERATIONS / WORKER QUEUE" title="Executions" description="Review dependency-ordered actions before work reaches a target. Queue workers are not connected in this build." action={<StatusBadge tone="warning">WORKER OFFLINE</StatusBadge>} />
      <div className="execution-alert glass-panel"><span className="callout-icon callout-amber"><LockKeyhole size={18} /></span><div><strong>Execution is disabled in this local interface.</strong><p>In the guide, API requests enqueue deterministic BullMQ jobs. A separate worker executes approved steps against a least-privilege target account.</p></div></div>
      <section className="execution-layout">
        <div className="glass-panel execution-card">
          <div className="execution-card-heading"><div><p className="eyebrow"><span className="eyebrow-rule" />PLAN PREVIEW</p><h2>{approvedRequest ? `Request ${approvedRequest.id}` : 'No approved request'}</h2></div><StatusBadge tone="neutral">DRY RUN ONLY</StatusBadge></div>
          <div className="execution-subject"><span className="subject-icon"><Fingerprint size={17} /></span><span><small>SUBJECT IDENTIFIER</small><strong>{approvedRequest?.subject ?? 'Approve a request to stage a plan'}</strong></span></div>
          <div className="plan-count-row"><span>DEPENDENCY ORDER</span><span>{previewSteps.length} proposed steps <i>·</i> {previewSteps.filter((step) => step.action === 'REVIEW').length} policy review</span></div>
          <div className="plan-steps">
            {previewSteps.map((step, index) => <div className="plan-step" key={step.table}>
              <span className={`step-index ${step.risk === 'REVIEW' ? 'step-index-amber' : ''}`}>{String(index + 1).padStart(2, '0')}</span>
              <div className="step-copy"><div><strong>{step.table}</strong><code>{step.field}</code></div><p>{step.reason}</p></div>
              <span className={`action-tag action-${step.action.toLowerCase()}`}>{step.action}</span>
            </div>)}
          </div>
          <div className="plan-policy"><CircleAlert size={15} /><span>Retained child data conflicts with deletion: resolve by anonymizing the parent, then request explicit approval.</span></div>
          <button className={`button ${preview ? 'button-secondary' : 'button-primary'} preview-button`} onClick={() => setPreview(!preview)}><Play size={15} />{preview ? 'Hide simulation notes' : 'Preview safe simulation'}</button>
          {preview && <p className="inline-notice" role="status">Preview only: no SQL was generated, queued, or executed.</p>}
        </div>
        <aside className="glass-panel execution-side">
          <div className="side-section-title"><Workflow size={16} /><h2>Execution envelope</h2></div>
          <div className="envelope-row"><span>Queue adapter</span><strong>Not configured</strong></div>
          <div className="envelope-row"><span>Idempotency</span><strong>Deterministic step key</strong></div>
          <div className="envelope-row"><span>Concurrency</span><strong>Serialized per request</strong></div>
          <div className="envelope-row"><span>Target writes</span><strong className="text-amber">Disabled</strong></div>
          <div className="envelope-callout"><ShieldCheck size={17} /><span><strong>Human gate</strong><small>Approved plans are still validated against scanned identifiers before execution.</small></span></div>
        </aside>
      </section>
      <section className="glass-panel activity-timeline">
        <div className="section-title-row"><div><h2>Worker activity</h2><p>Execution events are empty until the queue and worker are implemented.</p></div><span className="timeline-empty-icon"><Clock3 size={18} /></span></div>
        <div className="empty-state-inline"><span className="empty-state-icon"><Database size={18} /></span><span><strong>No worker events</strong><small>This page does not imply target mutations or job completion.</small></span></div>
      </section>
    </div>
  );
}