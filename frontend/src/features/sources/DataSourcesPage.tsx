import { useState, type FormEvent } from 'react';
import { Activity, Check, Database, Link2, Plus, Radio, Server, ShieldCheck, X } from 'lucide-react';
import { PageHeading } from '../../components/ui/PageHeading';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useDemoStore } from '../demo/demoStore';

const initialForm = { name: '', host: '', databaseName: '', user: '', password: '' };

export function DataSourcesPage() {
  const sources = useDemoStore((state) => state.sources);
  const addSource = useDemoStore((state) => state.addSource);
  const setSourceStatus = useDemoStore((state) => state.setSourceStatus);
  const [form, setForm] = useState(initialForm);
  const [formOpen, setFormOpen] = useState(false);
  const [message, setMessage] = useState('');

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    addSource({ name: form.name, host: form.host, databaseName: form.databaseName });
    setForm(initialForm);
    setFormOpen(false);
    setMessage('Source saved in this browser session. Credentials are not sent or stored.');
  }

  return (
    <div className="page-stack">
      <PageHeading eyebrow="DISCOVERY / CONNECTIONS" title="Data Sources" description="Manage targets that ErasePath can inspect. Credentials and connection tests are not wired in this interface." action={<button className="button button-primary" onClick={() => { setFormOpen(!formOpen); setMessage(''); }}>{formOpen ? <X size={16} /> : <Plus size={16} />}{formOpen ? 'Close form' : 'Add source'}</button>} />
      {formOpen && <form className="glass-panel source-form" onSubmit={submit}>
        <div className="form-heading"><div className="metric-icon"><Database size={17} /></div><div><strong>Register a MySQL source</strong><small>Local demo only. This form never transmits credentials.</small></div></div>
        <div className="form-grid">
          <label>Source name<input required maxLength={100} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Production replica" /></label>
          <label>Host and port<input required maxLength={255} value={form.host} onChange={(event) => setForm({ ...form, host: event.target.value })} placeholder="localhost:3308" /></label>
          <label>Database<input required maxLength={64} value={form.databaseName} onChange={(event) => setForm({ ...form, databaseName: event.target.value })} placeholder="erasepath_demo" /></label>
          <label>Username<input autoComplete="off" value={form.user} onChange={(event) => setForm({ ...form, user: event.target.value })} placeholder="Optional in this demo" /></label>
          <label>Password<input type="password" autoComplete="new-password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} placeholder="Never stored" /></label>
        </div>
        <div className="form-footer"><span><ShieldCheck size={14} /> A real connector needs encrypted credentials and a host allowlist.</span><button className="button button-secondary" type="submit"><Check size={15} /> Save local source</button></div>
      </form>}
      {message && <p className="inline-notice" role="status">{message}</p>}

      <section className="source-summary glass-panel">
        <div><span className="summary-icon"><Server size={18} /></span><span><strong>{sources.length} sources</strong><small>Configured for this session</small></span></div>
        <div><span className="summary-icon summary-icon-green"><Radio size={18} /></span><span><strong>Target access disabled</strong><small>No target connection is opened from the UI</small></span></div>
        <div><span className="summary-icon summary-icon-blue"><Activity size={18} /></span><span><strong>Scan queue inactive</strong><small>BullMQ worker not configured yet</small></span></div>
      </section>

      <section className="source-grid">
        {sources.map((source, index) => <article className="source-card glass-panel" key={source.id}>
          <div className="source-card-top"><span className="source-emblem"><Database size={19} /></span><StatusBadge tone={source.status === 'Connected' || source.status === 'Ready' ? 'success' : source.status === 'Connection failed' ? 'danger' : 'warning'}>{source.status.toUpperCase()}</StatusBadge></div>
          <h2>{source.name}</h2><p className="source-address"><Link2 size={14} />{source.host} <span>/</span> {source.databaseName}</p>
          <div className="source-properties"><div><span>TYPE</span><strong>MySQL</strong></div><div><span>SCHEMA OBJECTS</span><strong>{index === 0 ? '9 tables · 52 columns' : 'Not scanned'}</strong></div><div><span>CREDENTIALS</span><strong className="text-green">{index === 0 ? 'Guide demo values' : 'Not retained'}</strong></div></div>
          <div className="source-card-footer"><span>{index === 0 ? 'Schema fixture available' : 'Local-only registration'}</span><button className="button button-quiet button-compact" disabled={source.status === 'Connected'} onClick={() => setSourceStatus(source.id, 'Connected')}><Activity size={14} /> {source.status === 'Connected' ? 'Tested' : 'Simulate test'}</button></div>
        </article>)}
      </section>
      <div className="security-callout glass-panel"><span className="callout-icon"><ShieldCheck size={18} /></span><div><strong>Target connections are a security boundary.</strong><p>The implementation guide requires credential encryption at rest, a host allowlist, identifier validation, and least-privilege target accounts before scans can run.</p></div></div>
      <p className="demo-disclaimer">Source changes and test statuses exist only in browser memory. They reset when the app reloads.</p>
    </div>
  );
}