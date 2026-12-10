import { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Clock3, Database, Fingerprint, LockKeyhole, Play, ShieldCheck, Workflow } from 'lucide-react';
import { PageHeading } from '../../components/ui/PageHeading';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { api } from '../../services/api';

interface PlanStep {
  id: number;
  stepOrder: number;
  action: string;
  tableName: string;
  columnName: string | null;
  reason: string;
  risk: string;
  status: string;
  rowsAffected: number | null;
}

interface ApiRequest {
  id: number;
  subjectIdentifier: string;
  status: string;
  steps?: PlanStep[];
}

export function ExecutionPage() {
  const qc = useQueryClient();
  const [activeId, setActiveId] = useState<number | null>(null);
  const [pollingId, setPollingId] = useState<number | null>(null);

  const { data: requestsData } = useQuery<{ requests: ApiRequest[] }>({
    queryKey: ['requests'],
    queryFn: () => api.get('/requests').then((r) => r.data),
    refetchInterval: pollingId ? 1500 : 3000,
    retry: false,
  });

  const requests = requestsData?.requests ?? [];
  const approvedRequests = requests.filter((r) =>
    ['APPROVED', 'RUNNING', 'PARTIAL', 'COMPLETED', 'FAILED'].includes(r.status),
  );
  const active = approvedRequests.find((r) => r.id === activeId) ?? approvedRequests[0] ?? null;

  const { data: detailData } = useQuery<{ request: ApiRequest }>({
    queryKey: ['request', active?.id],
    queryFn: () => api.get(`/requests/${active!.id}`).then((r) => r.data),
    enabled: !!active?.id,
    refetchInterval: pollingId === active?.id ? 1500 : false,
  });

  const detail = detailData?.request ?? active;

  useEffect(() => {
    if (!pollingId || !detail) return;
    if (['COMPLETED', 'FAILED', 'CANCELLED'].includes(detail.status)) {
      setPollingId(null);
      qc.invalidateQueries({ queryKey: ['requests'] });
    }
  }, [detail, pollingId, qc]);

  const executeMutation = useMutation({
    mutationFn: (id: number) => api.post(`/requests/${id}/execute`),
    onSuccess: (_, id) => {
      setPollingId(id);
      qc.invalidateQueries({ queryKey: ['requests'] });
      qc.invalidateQueries({ queryKey: ['request', id] });
    },
  });

  const steps = detail?.steps ?? [];
  const isPolling = pollingId === active?.id;

  return (
    <div className="page-stack">
      <PageHeading
        eyebrow="OPERATIONS / WORKER QUEUE"
        title="Executions"
        description="Dependency-ordered actions executed by the BullMQ worker against the target database."
        action={<StatusBadge tone={isPolling ? 'success' : 'warning'}>{isPolling ? 'WORKER ACTIVE' : 'WORKER IDLE'}</StatusBadge>}
      />

      {!active && (
        <div className="execution-alert glass-panel">
          <span className="callout-icon callout-amber"><LockKeyhole size={18} /></span>
          <div>
            <strong>No approved requests.</strong>
            <p>Approve a request on the Requests page to stage an execution plan.</p>
          </div>
        </div>
      )}

      {active && (
        <section className="execution-layout">
          <div className="glass-panel execution-card">
            <div className="execution-card-heading">
              <div>
                <p className="eyebrow"><span className="eyebrow-rule" />EXECUTION PLAN</p>
                <h2>Request ER-{active.id}</h2>
              </div>
              <StatusBadge tone={
                active.status === 'COMPLETED' ? 'success' :
                active.status === 'FAILED' ? 'danger' :
                active.status === 'RUNNING' ? 'violet' : 'neutral'
              }>{active.status}</StatusBadge>
            </div>
            <div className="execution-subject">
              <span className="subject-icon"><Fingerprint size={17} /></span>
              <span><small>SUBJECT IDENTIFIER</small><strong>{active.subjectIdentifier}</strong></span>
            </div>
            <div className="plan-count-row">
              <span>DEPENDENCY ORDER</span>
              <span>{steps.length} steps{isPolling ? ' · executing…' : ''}</span>
            </div>
            <div className="plan-steps">
              {steps.map((step, i) => (
                <div
                  className={`plan-step ${step.status === 'COMPLETED' ? 'step-done' : step.status === 'FAILED' ? 'step-failed' : ''}`}
                  key={step.id}
                >
                  <span className={`step-index ${step.risk === 'REVIEW' ? 'step-index-amber' : ''}`}>
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <div className="step-copy">
                    <div><strong>{step.tableName}</strong>{step.columnName && <code>{step.columnName}</code>}</div>
                    <p>{step.reason}</p>
                  </div>
                  <span className={`action-tag action-${step.action.toLowerCase()}`}>{step.action}</span>
                  {step.rowsAffected != null && (
                    <span className="mono-value" style={{ fontSize: '0.72rem', marginLeft: 'auto' }}>{step.rowsAffected} rows</span>
                  )}
                </div>
              ))}
              {!steps.length && (
                <p style={{ opacity: 0.5, fontSize: '0.8rem', margin: '1rem 0' }}>
                  Plan steps load after analysis completes.
                </p>
              )}
            </div>
            {active.status === 'APPROVED' && (
              <button
                className="button button-primary preview-button"
                onClick={() => executeMutation.mutate(active.id)}
                disabled={executeMutation.isPending}
              >
                <Play size={15} />
                {executeMutation.isPending ? 'Queueing…' : 'Execute plan'}
              </button>
            )}
          </div>

          <aside className="glass-panel execution-side">
            <div className="side-section-title"><Workflow size={16} /><h2>Execution envelope</h2></div>
            <div className="envelope-row"><span>Queue adapter</span><strong>BullMQ / Redis</strong></div>
            <div className="envelope-row"><span>Idempotency</span><strong>Deterministic step key</strong></div>
            <div className="envelope-row"><span>Concurrency</span><strong>Serialized per request</strong></div>
            <div className="envelope-row">
              <span>Target writes</span>
              <strong className={
                active.status === 'APPROVED' || active.status === 'COMPLETED' ? 'text-green' : 'text-amber'
              }>
                {active.status === 'APPROVED' ? 'Armed' : active.status}
              </strong>
            </div>
            <div className="envelope-callout">
              <ShieldCheck size={17} />
              <span><strong>Human gate</strong><small>Only APPROVED requests can execute.</small></span>
            </div>
          </aside>
        </section>
      )}

      <section className="glass-panel activity-timeline">
        <div className="section-title-row">
          <div><h2>All approved requests</h2><p>Select to view plan</p></div>
          <span className="timeline-empty-icon"><Clock3 size={18} /></span>
        </div>
        {approvedRequests.length === 0 ? (
          <div className="empty-state-inline">
            <span className="empty-state-icon"><Database size={18} /></span>
            <span><strong>No approved executions</strong><small>Approve a request to unlock execution.</small></span>
          </div>
        ) : (
          <div className="request-list">
            {approvedRequests.map((r) => (
              <button
                key={r.id}
                className={`request-row ${r.id === active?.id ? 'request-row-active' : ''}`}
                onClick={() => setActiveId(r.id)}
                style={{ width: '100%', textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer' }}
              >
                <span className="request-detail">
                  <strong>ER-{r.id}</strong>
                  <small>{r.subjectIdentifier}</small>
                </span>
                <StatusBadge tone={
                  r.status === 'COMPLETED' ? 'success' :
                  r.status === 'FAILED' ? 'danger' :
                  r.status === 'RUNNING' ? 'violet' : 'neutral'
                }>{r.status}</StatusBadge>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
