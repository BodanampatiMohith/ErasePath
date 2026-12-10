import { useState, type FormEvent } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Activity, Check, Database, Link2, Plus, Radio, Server, ShieldCheck, X } from 'lucide-react';
import { PageHeading } from '../../components/ui/PageHeading';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { api } from '../../services/api';

interface Source {
  id: number;
  name: string;
  type: string;
  host: string | null;
  port: number | null;
  databaseName: string | null;
  status: string;
  createdAt: string;
}

const initialForm = { name: '', host: '', port: '3308', databaseName: '', user: '', password: '' };

export function DataSourcesPage() {
  const qc = useQueryClient();
  const [form, setForm] = useState(initialForm);
  const [formOpen, setFormOpen] = useState(false);
  const [message, setMessage] = useState('');

  const { data, isError } = useQuery<{ sources: Source[] }>({
    queryKey: ['sources'],
    queryFn: () => api.get('/sources').then((r) => r.data),
    retry: false,
  });
  const sources: Source[] = data?.sources ?? [];

  const createMutation = useMutation({
    mutationFn: (body: typeof initialForm) =>
      api.post('/sources', { ...body, port: Number(body.port) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['sources'] });
      setForm(initialForm);
      setFormOpen(false);
      setMessage('Source registered and credentials encrypted.');
    },
    onError: () => setMessage('Failed to save source. Check API connection.'),
  });

  const testMutation = useMutation({
    mutationFn: (id: number) => api.post(`/sources/${id}/test`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['sources'] }),
  });

  const scanMutation = useMutation({
    mutationFn: (id: number) => api.post(`/sources/${id}/scan`),
    onSuccess: () => setMessage('Scan queued. Results will appear after the worker completes.'),
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    createMutation.mutate(form);
  }

  return (
    <div className="page-stack">
      <PageHeading
        eyebrow="DISCOVERY / CONNECTIONS"
        title="Data Sources"
        description="Manage targets that ErasePath can inspect. Credentials are encrypted at rest."
        action={
          <button
            className="button button-primary"
            onClick={() => { setFormOpen(!formOpen); setMessage(''); }}
          >
            {formOpen ? <X size={16} /> : <Plus size={16} />}
            {formOpen ? 'Close form' : 'Add source'}
          </button>
        }
      />

      {formOpen && (
        <form className="glass-panel source-form" onSubmit={submit}>
          <div className="form-heading">
            <div className="metric-icon"><Database size={17} /></div>
            <div><strong>Register a MySQL source</strong><small>Credentials encrypted with AES-256-GCM before storage.</small></div>
          </div>
          <div className="form-grid">
            <label>Source name<input required maxLength={100} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Production replica" /></label>
            <label>Host<input required maxLength={255} value={form.host} onChange={(e) => setForm({ ...form, host: e.target.value })} placeholder="localhost" /></label>
            <label>Port<input required type="number" value={form.port} onChange={(e) => setForm({ ...form, port: e.target.value })} placeholder="3308" /></label>
            <label>Database<input required maxLength={64} value={form.databaseName} onChange={(e) => setForm({ ...form, databaseName: e.target.value })} placeholder="erasepath_demo" /></label>
            <label>Username<input autoComplete="off" value={form.user} onChange={(e) => setForm({ ...form, user: e.target.value })} placeholder="erasepath_ro" /></label>
            <label>Password<input type="password" autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></label>
          </div>
          <div className="form-footer">
            <span><ShieldCheck size={14} /> Credentials encrypted with AES-256-GCM before database storage.</span>
            <button className="button button-secondary" type="submit" disabled={createMutation.isPending}>
              <Check size={15} /> {createMutation.isPending ? 'Saving…' : 'Save source'}
            </button>
          </div>
        </form>
      )}

      {message && <p className="inline-notice" role="status">{message}</p>}
      {isError && <p className="inline-notice" role="status">API unavailable — connect the backend and run migrations to manage real sources.</p>}

      <section className="source-summary glass-panel">
        <div><span className="summary-icon"><Server size={18} /></span><span><strong>{sources.length} sources</strong><small>Registered in platform database</small></span></div>
        <div><span className="summary-icon summary-icon-green"><Radio size={18} /></span><span><strong>Target access</strong><small>Isolated connector, read-only scan</small></span></div>
        <div><span className="summary-icon summary-icon-blue"><Activity size={18} /></span><span><strong>Scan queue</strong><small>BullMQ worker</small></span></div>
      </section>

      <section className="source-grid">
        {sources.map((source) => (
          <article className="source-card glass-panel" key={source.id}>
            <div className="source-card-top">
              <span className="source-emblem"><Database size={19} /></span>
              <StatusBadge tone={source.status === 'CONNECTED' ? 'success' : source.status === 'ERROR' ? 'danger' : 'warning'}>
                {source.status}
              </StatusBadge>
            </div>
            <h2>{source.name}</h2>
            <p className="source-address"><Link2 size={14} />{source.host}:{source.port} <span>/</span> {source.databaseName}</p>
            <div className="source-properties">
              <div><span>TYPE</span><strong>MySQL</strong></div>
              <div><span>CREDENTIALS</span><strong className="text-green">AES-256-GCM</strong></div>
            </div>
            <div className="source-card-footer">
              <span>Registered {new Date(source.createdAt).toLocaleDateString()}</span>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  className="button button-quiet button-compact"
                  disabled={testMutation.isPending}
                  onClick={() => testMutation.mutate(source.id)}
                >
                  <Activity size={14} /> Test
                </button>
                <button
                  className="button button-quiet button-compact"
                  disabled={scanMutation.isPending}
                  onClick={() => scanMutation.mutate(source.id)}
                >
                  Scan
                </button>
              </div>
            </div>
          </article>
        ))}
      </section>

      <div className="security-callout glass-panel">
        <span className="callout-icon"><ShieldCheck size={18} /></span>
        <div>
          <strong>Target connections are a security boundary.</strong>
          <p>Credentials are encrypted with AES-256-GCM. The connector uses escaped identifiers and a read-only account for scans.</p>
        </div>
      </div>
    </div>
  );
}
