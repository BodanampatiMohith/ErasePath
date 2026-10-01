import { ArrowRight, Fingerprint, Hash, ScanSearch, ShieldCheck, ShieldQuestion } from 'lucide-react';
import { PageHeading } from '../../components/ui/PageHeading';

const steps = [
  { icon: Fingerprint, title: 'Capture pre-image hashes', note: 'Salted hashes recorded before any approved write', state: 'Required' },
  { icon: ScanSearch, title: 'Rescan all locations', note: 'Search discovered PII columns and approved relationships', state: 'Required' },
  { icon: Hash, title: 'Compare residuals', note: 'Compare matches without retaining raw subject values', state: 'Required' },
  { icon: ShieldCheck, title: 'Issue verification report', note: 'Persist a report and link it to the audit trail', state: 'Required' },
];

export function VerificationPage() {
  return (
    <div className="page-stack">
      <PageHeading eyebrow="TRUST / INDEPENDENT CHECK" title="Verification" description="A successful delete is not proof of erasure. Verification must search again using pre-execution hashes." action={<span className="readiness-pill"><ShieldQuestion size={15} /> NOT CONFIGURED</span>} />
      <section className="verification-banner glass-panel"><span className="verification-emblem"><ShieldQuestion size={22} /></span><div><p className="eyebrow"><span className="eyebrow-rule eyebrow-rule-amber" />NO REPORTS YET</p><h2>Verification service is not connected.</h2><p>There are no completed execution runs or residual scans in this workspace. No pass/fail claim is being made.</p></div></section>
      <section className="glass-panel verification-process">
        <div className="section-title-row"><div><h2>Verification protocol</h2><p>Guide-defined steps required before a request can be marked complete</p></div><span className="panel-kicker">PART 10 IN GUIDE</span></div>
        <div className="verification-steps">{steps.map(({ icon: Icon, title, note, state }, index) => <div className="verification-step" key={title}><span className="verification-step-icon"><Icon size={17} /></span><div><strong>{title}</strong><small>{note}</small></div><span className="required-tag">{state}</span>{index < steps.length - 1 && <ArrowRight size={14} className="verification-arrow" />}</div>)}</div>
      </section>
      <section className="glass-panel report-panel"><div className="section-title-row"><div><h2>Verification reports</h2><p>Persisted evidence from completed workflows</p></div><span className="report-count">0</span></div><div className="empty-state"><span className="empty-state-icon"><ShieldCheck size={20} /></span><strong>No reports recorded</strong><p>Reports will appear after an approved execution and a completed residual scan.</p></div></section>
      <p className="demo-disclaimer">Verification is an independent stage. This page does not infer success from a plan preview or request status.</p>
    </div>
  );
}