import { useState, type FormEvent } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, Check, CircleAlert, Fingerprint, Plus, Search, ShieldCheck, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageHeading } from '../../components/ui/PageHeading';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { api } from '../../services/api';

interface ApiRequest {
  id: number;
  subjectIdentifier: string;
  subjectType: string;
  status: string;
  createdAt: string;
  dataSourceId: number;
  _count: { steps: number };
}

interface ApiSource { id: number; name: string; }

function statusTone(status: string): 'success' | 'warning' | 'violet' | 'neutral' | 'danger' {
  if (status === 'COMPLETED') return 'success';
  if (['PENDING', 'PENDING_APPROVAL'].includes(status)) return 'warning';
  if (['APPROVED', 'PLAN_READY'].includes(status)) return 'violet';
  if (['FAILED', 'CANCELLED'].includes(status)) return 'danger';
  return 'neutral';
}

function statusLabel(status: string) {
  const map: Record<string, string> = {
    PENDING: 'Pending', ANALYZING: 'Analyzing', PLAN_READY: 'Plan ready',
    PENDING_APPROVAL: 'Awaiting approval', APPROVED: 'Approved', RUNNING: 'Running',
    PARTIAL: 'Partial', COMPLETED: 'Verified', FAILED: 'Failed', CANCELLED: 'Cancelled',
  };
  return map[status] ?? status;
}

export function RequestsPage() {
  const qc = useQueryClient();
  const [subject, setSubject] = useState('');
  const [subjectType, setSubjectType] = useState('email');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [filter, setFilter] = useState('All requests');
  const [search, setSearch] = useState('');

  const { data: requestsData, isError } = useQuery<{ requests: ApiRequest[] }>({
    queryKey: ['requests'],
    queryFn: () => api.get('/requests').then((r) => r.data),
    refetchInterval: 5000,
    retry: false,
  });

  const { data: sourcesData } = useQuery<{ sources: ApiSource[] }>({
    queryKey: ['sources'],
    queryFn: () => api.get('/sources').then((r) => r.data),
    retry: false,
  });

  const requests = requestsData?.requests ?? [];
  const sources = sourcesData?.sources ?? [];
  const firstSourceId = sources[0]?.id;

  const createMutation = useMutation({
    mutationFn: () => api.post('/requests', {
      dataSourceId: firstSourceId,
      subjectType,
      subjectIdentifier: subject.trim(),
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['requests'] });
      setSubject('');
      setDialogOpen(false);
    },
  });

  const approveMutation = useMutation({
    mutationFn: (id: number) => api.post(`/requests/${id}/approve`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['requests'] }),
  });

  const analyzeMutation = useMutation({
    mutationFn: (id: number) => api.post(`/requests/${id}/analyze`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['requests'] }),
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!firstSourceId) return;
    createMutation.mutate();
  }

  const filtered = requests.filter((r) => {
    const matchesSearch = r.subjectIdentifier.toLowerCase().includes(search.toLowerCase());
    const matchesFilter =
      filter === 'All requests' ||
      (filter === 'Awaiting approval' && r.status === 'PENDING_APPROVAL') ||
      (filter === 'Plan ready' && r.status === 'PLAN_READY') ||
      (filter === 'Approved' && r.status === 'APPROVED') ||
      (filter === 'Verified' && r.status === 'COMPLETED');
    return matchesSearch && matchesFilter;
  });

  return (
    <div className="page-stack">
      <PageHeading
        eyebrow="OPERATIONS / SUBJECT RIGHTS"
        title="Erasure Requests"
        description="Track requests from identity lookup through human approval and execution."
        action={
          <button className="button button-primary" onClick={() => setDialogOpen(true)} disabled={!firstSourceId}>
            <Plus size={16} /> New request
          </button>
        }
      />

      {isError && <p className="inline-notice">API unavailable — connect the backend to manage real requests.</p>}

      <section className="request-metrics">
        <div className="glass-panel compact-metric">
          <span>OPEN REQUESTS</span>
          <strong>{requests.filter((r) => !['COMPLETED', 'FAILED', 'CANCELLED'].includes(r.status)).length.toString().padStart(2, '0')}</strong>
          <small>Awaiting action</small>
        </div>
        <div className="glass-panel compact-metric">
          <span>APPROVAL GATE</span>
          <strong className="compact-metric-word">Required</strong>
          <small>Admin-only sign-off</small>
        </div>
        <div className="glass-panel compact-metric">
          <span>EXECUTION MODE</span>
          <strong className="compact-metric-word text-green">BullMQ</strong>
          <small>Queue-backed worker</small>
        </div>
      </section>

      <section className="glass-panel table-panel">
        <div className="table-toolbar">
          <div><h2>Request register</h2><p>{requests.length} requests</p></div>
          <div className="table-tools">
            <label className="search-field search-field-small">
              <Search size={14} />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search subject" aria-label="Search requests" />
            </label>
            <select value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter requests">
              <option>All requests</option>
              <option>Awaiting approval</option>
              <option>Plan ready</option>
              <option>Approved</option>
              <option>Verified</option>
            </select>
          </div>
        </div>
        <div className="data-table-wrap">
          <table className="data-table">
            <thead><tr><th>ID</th><th>SUBJECT</th><th>STATUS</th><th>STEPS</th><th>CREATED</th><th><span className="sr-only">Action</span></th></tr></thead>
            <tbody>
              {filtered.map((r) => (
                <tr key={r.id}>
                  <td className="mono-value">ER-{r.id}</td>
                  <td><span className="table-subject"><Fingerprint size={14} />{r.subjectIdentifier}</span></td>
                  <td><StatusBadge tone={statusTone(r.status)}>{statusLabel(r.status)}</StatusBadge></td>
                  <td className="mono-value">{r._count.steps || '—'}</td>
                  <td className="muted-cell">{new Date(r.createdAt).toLocaleDateString()}</td>
                  <td>
                    {r.status === 'PENDING' && (
                      <button className="button button-quiet button-compact" onClick={() => analyzeMutation.mutate(r.id)} disabled={analyzeMutation.isPending}>
                        Analyze
                      </button>
                    )}
                    {r.status === 'PLAN_READY' && (
                      <button className="button button-quiet button-compact" onClick={() => approveMutation.mutate(r.id)} disabled={approveMutation.isPending}>
                        <Check size={14} /> Approve
                      </button>
                    )}
                    {!['PENDING', 'PLAN_READY'].includes(r.status) && (
                      <Link className="icon-button" to="/executions" aria-label={`Open ER-${r.id}`}><ArrowRight size={15} /></Link>
                    )}
                  </td>
                </tr>
              ))}
              {!filtered.length && <tr><td colSpan={6} className="empty-table">No requests match this filter.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <div className="security-callout glass-panel">
        <span className="callout-icon callout-amber"><CircleAlert size={18} /></span>
        <div>
          <strong>Identity values are sensitive.</strong>
          <p>Subject identifiers are stored with a per-request random salt. Raw values are never logged.</p>
        </div>
        <ShieldCheck size={18} className="callout-trailing" />
      </div>

      {dialogOpen && (
        <div className="dialog-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) setDialogOpen(false); }}>
          <form className="request-dialog glass-panel" onSubmit={submit} role="dialog" aria-modal="true" aria-labelledby="new-request-title">
            <div className="dialog-heading">
              <span className="dialog-icon"><Fingerprint size={18} /></span>
              <button className="icon-button" type="button" aria-label="Close dialog" onClick={() => setDialogOpen(false)}><X size={17} /></button>
            </div>
            <p className="eyebrow"><span className="eyebrow-rule" />SUBJECT RIGHTS</p>
            <h2 id="new-request-title">Create erasure request</h2>
            {!firstSourceId && <p className="dialog-warning"><CircleAlert size={15} /> No data source registered. Add a source first.</p>}
            <label className="dialog-label">
              Subject type
              <select value={subjectType} onChange={(e) => setSubjectType(e.target.value)}>
                <option value="email">Email</option>
                <option value="user_id">User ID</option>
                <option value="phone">Phone</option>
              </select>
            </label>
            <label className="dialog-label">
              Subject identifier
              <input autoFocus required maxLength={255} value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="name@example.test" />
            </label>
            <label className="dialog-label">
              Target source
              <select defaultValue={firstSourceId}>
                {sources.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </label>
            <button className="button button-primary dialog-submit" type="submit" disabled={createMutation.isPending || !firstSourceId}>
              <Plus size={15} /> {createMutation.isPending ? 'Creating…' : 'Create request'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
