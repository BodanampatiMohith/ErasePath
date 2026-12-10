import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowDownToLine, Fingerprint, Hash, LockKeyhole, ScrollText, ShieldCheck } from 'lucide-react';
import { PageHeading } from '../../components/ui/PageHeading';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { api } from '../../services/api';

interface AuditEvent {
  id: number;
  actorId: number | null;
  eventType: string;
  resourceType: string | null;
  resourceId: string | null;
  payload: unknown;
  eventHash: string;
  previousHash: string | null;
  createdAt: string;
}

export function AuditPage() {
  const [before, setBefore] = useState<number | undefined>(undefined);

  const { data, isError } = useQuery<{ events: AuditEvent[]; nextBefore: number | null }>({
    queryKey: ['audit', before],
    queryFn: () => api.get('/audit', { params: { limit: 50, ...(before ? { before } : {}) } }).then((r) => r.data),
    retry: false,
  });

  const events = data?.events ?? [];
  const hasMore = !!data?.nextBefore;

  return (
    <div className="page-stack">
      <PageHeading
        eyebrow="TRUST / IMMUTABLE HISTORY"
        title="Audit Logs"
        description="Chained SHA-256 event log. Each event includes the hash of the preceding event."
        action={
          <button className="button button-secondary" disabled title="Export not implemented">
            <ArrowDownToLine size={15} /> Export log
          </button>
        }
      />

      <section className="audit-overview">
        <div className="glass-panel audit-stat">
          <span className="audit-stat-icon"><Hash size={17} /></span>
          <span>
            <small>CHAIN STATUS</small>
            <strong>{events.length ? 'Active' : 'Empty'}</strong>
            <StatusBadge tone={events.length ? 'success' : 'warning'}>
              {events.length ? `${events.length} EVENTS` : 'NO EVENTS'}
            </StatusBadge>
          </span>
        </div>
        <div className="glass-panel audit-stat">
          <span className="audit-stat-icon audit-stat-green"><LockKeyhole size={17} /></span>
          <span>
            <small>APPEND MODEL</small>
            <strong>Per-organization lock</strong>
            <StatusBadge tone="neutral">ACTIVE</StatusBadge>
          </span>
        </div>
        <div className="glass-panel audit-stat">
          <span className="audit-stat-icon audit-stat-violet"><Fingerprint size={17} /></span>
          <span>
            <small>EVENT REDACTION</small>
            <strong>Raw identifiers excluded</strong>
            <StatusBadge tone="neutral">ENFORCED</StatusBadge>
          </span>
        </div>
      </section>

      <section className="glass-panel audit-log-panel">
        <div className="section-title-row">
          <div><h2>Event ledger</h2><p>Newest first · SHA-256 chained</p></div>
          <span className="panel-kicker"><ScrollText size={13} /> AUDIT TRAIL</span>
        </div>
        {isError && (
          <p className="inline-notice">API unavailable — connect the backend to view events.</p>
        )}
        {!isError && events.length === 0 ? (
          <div className="audit-empty">
            <div className="audit-empty-seal"><ShieldCheck size={24} /></div>
            <strong>No audit events yet</strong>
            <p>Events appear after authenticated API actions (create/approve/execute requests).</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {events.map((ev) => (
              <div
                key={ev.id}
                className="glass-panel"
                style={{ padding: '0.75rem 1rem', display: 'flex', gap: '1rem', alignItems: 'flex-start', flexWrap: 'wrap' }}
              >
                <span className="mono-value" style={{ fontSize: '0.7rem', opacity: 0.5, minWidth: 32 }}>#{ev.id}</span>
                <div style={{ flex: 1 }}>
                  <strong style={{ fontSize: '0.8rem' }}>{ev.eventType}</strong>
                  {ev.resourceType && (
                    <small style={{ marginLeft: '0.5rem', opacity: 0.6 }}>{ev.resourceType}/{ev.resourceId}</small>
                  )}
                  <div className="mono-value" style={{ fontSize: '0.65rem', opacity: 0.4, marginTop: '0.2rem' }}>
                    {ev.eventHash.slice(0, 16)}…{ev.previousHash ? ` ← ${ev.previousHash.slice(0, 8)}…` : ' (genesis)'}
                  </div>
                </div>
                <span style={{ fontSize: '0.72rem', opacity: 0.5, whiteSpace: 'nowrap' }}>
                  {new Date(ev.createdAt).toLocaleString()}
                </span>
              </div>
            ))}
            {hasMore && (
              <button className="button button-quiet" onClick={() => setBefore(data?.nextBefore ?? undefined)}>
                Load more
              </button>
            )}
          </div>
        )}
      </section>

      <div className="security-callout glass-panel">
        <span className="callout-icon"><LockKeyhole size={18} /></span>
        <div>
          <strong>Audit integrity.</strong>
          <p>Each event is hashed with SHA-256 incorporating the previous event hash, creating a tamper-evident chain. A per-org transaction lock prevents concurrent chain forks.</p>
        </div>
      </div>
    </div>
  );
}
