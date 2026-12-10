import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, Fingerprint, Hash, ScanSearch, ShieldCheck, ShieldQuestion } from 'lucide-react';
import { PageHeading } from '../../components/ui/PageHeading';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { api } from '../../services/api';

interface VerifyReport {
  id: number;
  erasureRequestId: number;
  tablesScanned: number;
  locationsChecked: number;
  residualCount: number;
  status: 'PASSED' | 'FAILED' | 'PARTIAL';
  createdAt: string;
}

interface ApiRequest { id: number; subjectIdentifier: string; status: string; }

const steps = [
  { icon: Fingerprint, title: 'Capture pre-image hashes', note: 'Salted hashes recorded before any approved write' },
  { icon: ScanSearch, title: 'Rescan all locations', note: 'Search discovered PII columns and approved relationships' },
  { icon: Hash, title: 'Compare residuals', note: 'Compare matches without retaining raw subject values' },
  { icon: ShieldCheck, title: 'Issue verification report', note: 'Persist a report and link it to the audit trail' },
];

export function VerificationPage() {
  const qc = useQueryClient();
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const { data: requestsData } = useQuery<{ requests: ApiRequest[] }>({
    queryKey: ['requests'],
    queryFn: () => api.get('/requests').then((r) => r.data),
    retry: false,
  });

  const completedRequests = (requestsData?.requests ?? []).filter((r) =>
    ['COMPLETED', 'PARTIAL'].includes(r.status),
  );
  const activeId = selectedId ?? completedRequests[0]?.id ?? null;

  const { data: reportsData } = useQuery<{ reports: VerifyReport[] }>({
    queryKey: ['verify', activeId],
    queryFn: () => api.get(`/verify/${activeId}`).then((r) => r.data),
    enabled: !!activeId,
    retry: false,
  });
  const reports = reportsData?.reports ?? [];

  const verifyMutation = useMutation({
    mutationFn: (id: number) => api.post(`/verify/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['verify', activeId] }),
  });

  const latestStatus = reports[0]?.status;

  return (
    <div className="page-stack">
      <PageHeading
        eyebrow="TRUST / INDEPENDENT CHECK"
        title="Verification"
        description="A successful delete is not proof of erasure. Verification re-scans using pre-execution hashes."
        action={
          <StatusBadge tone={latestStatus === 'PASSED' ? 'success' : latestStatus === 'FAILED' ? 'danger' : 'warning'}>
            {latestStatus ?? 'NO REPORTS'}
          </StatusBadge>
        }
      />

      {completedRequests.length === 0 ? (
        <section className="verification-banner glass-panel">
          <span className="verification-emblem"><ShieldQuestion size={22} /></span>
          <div>
            <p className="eyebrow"><span className="eyebrow-rule eyebrow-rule-amber" />NO COMPLETED EXECUTIONS</p>
            <h2>No completed execution runs yet.</h2>
            <p>Complete an execution on the Executions page before running verification.</p>
          </div>
        </section>
      ) : (
        <section className="glass-panel" style={{ padding: '1.5rem', display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <select
            value={activeId ?? ''}
            onChange={(e) => setSelectedId(Number(e.target.value))}
            style={{ flex: 1, minWidth: 200 }}
          >
            {completedRequests.map((r) => (
              <option key={r.id} value={r.id}>ER-{r.id} · {r.subjectIdentifier}</option>
            ))}
          </select>
          <button
            className="button button-primary"
            onClick={() => activeId && verifyMutation.mutate(activeId)}
            disabled={verifyMutation.isPending || !activeId}
          >
            <ScanSearch size={15} /> {verifyMutation.isPending ? 'Scanning…' : 'Run verification'}
          </button>
        </section>
      )}

      <section className="glass-panel verification-process">
        <div className="section-title-row">
          <div><h2>Verification protocol</h2><p>Steps required before a request is marked complete</p></div>
          <span className="panel-kicker">PART 10 IN GUIDE</span>
        </div>
        <div className="verification-steps">
          {steps.map(({ icon: Icon, title, note }, i) => (
            <div className="verification-step" key={title}>
              <span className="verification-step-icon"><Icon size={17} /></span>
              <div><strong>{title}</strong><small>{note}</small></div>
              {i < steps.length - 1 && <ArrowRight size={14} className="verification-arrow" />}
            </div>
          ))}
        </div>
      </section>

      <section className="glass-panel report-panel">
        <div className="section-title-row">
          <div><h2>Verification reports</h2><p>{activeId ? `ER-${activeId}` : 'Select a completed request'}</p></div>
          <span className="report-count">{reports.length}</span>
        </div>
        {!reports.length ? (
          <div className="empty-state">
            <span className="empty-state-icon"><ShieldCheck size={20} /></span>
            <strong>No reports yet</strong>
            <p>Run verification after a completed execution.</p>
          </div>
        ) : (
          reports.map((report) => (
            <div
              key={report.id}
              className="glass-panel"
              style={{ padding: '1rem', marginTop: '0.75rem', display: 'flex', gap: '1.5rem', flexWrap: 'wrap', alignItems: 'center' }}
            >
              <StatusBadge tone={report.status === 'PASSED' ? 'success' : report.status === 'PARTIAL' ? 'warning' : 'danger'}>
                {report.status}
              </StatusBadge>
              <span><small>Tables scanned</small> <strong>{report.tablesScanned}</strong></span>
              <span><small>Locations checked</small> <strong>{report.locationsChecked}</strong></span>
              <span>
                <small>Residuals found</small>{' '}
                <strong style={{ color: report.residualCount > 0 ? '#ff6b6b' : 'inherit' }}>{report.residualCount}</strong>
              </span>
              <span style={{ marginLeft: 'auto', fontSize: '0.75rem', opacity: 0.6 }}>
                {new Date(report.createdAt).toLocaleString()}
              </span>
            </div>
          ))
        )}
      </section>

      <p className="demo-disclaimer">Verification is an independent stage. Reports reflect actual residual scans against pre-image hashes.</p>
    </div>
  );
}
