import { useState, type FormEvent } from 'react';
import { ArrowRight, Check, CircleAlert, Fingerprint, Plus, Search, ShieldCheck, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageHeading } from '../../components/ui/PageHeading';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useDemoStore } from '../demo/demoStore';

export function RequestsPage() {
  const requests = useDemoStore((state) => state.requests);
  const addRequest = useDemoStore((state) => state.addRequest);
  const setRequestStatus = useDemoStore((state) => state.setRequestStatus);
  const [subject, setSubject] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [filter, setFilter] = useState('All requests');
  const [search, setSearch] = useState('');

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    addRequest(subject.trim());
    setSubject('');
    setDialogOpen(false);
  }

  const filtered = requests.filter((request) => request.subject.toLowerCase().includes(search.toLowerCase()) && (filter === 'All requests' || request.status === filter));

  return (
    <div className="page-stack">
      <PageHeading eyebrow="OPERATIONS / SUBJECT RIGHTS" title="Erasure Requests" description="Track requests from identity lookup through human approval. No request in this demo can mutate target data." action={<button className="button button-primary" onClick={() => setDialogOpen(true)}><Plus size={16} /> New request</button>} />
      <section className="request-metrics"><div className="glass-panel compact-metric"><span>OPEN REQUESTS</span><strong>{requests.filter((request) => request.status !== 'Verified').length.toString().padStart(2, '0')}</strong><small>Awaiting human action</small></div><div className="glass-panel compact-metric"><span>APPROVAL GATE</span><strong className="compact-metric-word">Required</strong><small>Separate operator sign-off</small></div><div className="glass-panel compact-metric"><span>EXECUTION MODE</span><strong className="compact-metric-word text-green">Disabled</strong><small>Worker service not connected</small></div></section>
      <section className="glass-panel table-panel">
        <div className="table-toolbar"><div><h2>Request register</h2><p>{requests.length} synthetic records</p></div><div className="table-tools"><label className="search-field search-field-small"><Search size={14} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search subject" aria-label="Search requests" /></label><select value={filter} onChange={(event) => setFilter(event.target.value)} aria-label="Filter requests"><option>All requests</option><option>Awaiting approval</option><option>Plan ready</option><option>Approved</option><option>Verified</option></select></div></div>
        <div className="data-table-wrap"><table className="data-table"><thead><tr><th>REQUEST</th><th>SUBJECT IDENTIFIER</th><th>SOURCE</th><th>STATUS</th><th>CREATED</th><th><span className="sr-only">Action</span></th></tr></thead><tbody>
          {filtered.map((request) => <tr key={request.id}><td className="mono-value">{request.id}</td><td><span className="table-subject"><Fingerprint size={14} />{request.subject}</span></td><td>{request.source}</td><td><StatusBadge tone={request.status === 'Verified' ? 'success' : request.status === 'Awaiting approval' ? 'warning' : request.status === 'Approved' ? 'violet' : 'neutral'}>{request.status}</StatusBadge></td><td className="muted-cell">{request.created}</td><td>{request.status === 'Awaiting approval' ? <button className="button button-quiet button-compact" onClick={() => setRequestStatus(request.id, 'Approved')}><Check size={14} /> Approve</button> : <Link className="icon-button" to="/executions" aria-label={`Open ${request.id}`}><ArrowRight size={15} /></Link>}</td></tr>)}
          {!filtered.length && <tr><td colSpan={6} className="empty-table">No requests match this filter.</td></tr>}
        </tbody></table></div>
      </section>
      <div className="security-callout glass-panel"><span className="callout-icon callout-amber"><CircleAlert size={18} /></span><div><strong>Identity values are sensitive.</strong><p>The production flow should store a salted hash for verification, avoid logging raw identifiers, and ensure the organization scope comes from the authenticated session.</p></div><ShieldCheck size={18} className="callout-trailing" /></div>
      <p className="demo-disclaimer">Approvals above change only browser-session state. There is no authentication or execution endpoint connected yet.</p>

      {dialogOpen && <div className="dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setDialogOpen(false); }}><form className="request-dialog glass-panel" onSubmit={submit} role="dialog" aria-modal="true" aria-labelledby="new-request-title">
        <div className="dialog-heading"><span className="dialog-icon"><Fingerprint size={18} /></span><button className="icon-button" type="button" aria-label="Close dialog" onClick={() => setDialogOpen(false)}><X size={17} /></button></div>
        <p className="eyebrow"><span className="eyebrow-rule" />SUBJECT RIGHTS</p><h2 id="new-request-title">Create erasure request</h2><p className="dialog-description">Enter a synthetic identity value. A real request needs identity validation and a pre-execution value snapshot.</p>
        <label className="dialog-label">Subject identifier<input autoFocus required maxLength={255} value={subject} onChange={(event) => setSubject(event.target.value)} placeholder="name@example.test" /></label>
        <label className="dialog-label">Target source<select defaultValue="Demo MySQL"><option>Demo MySQL</option></select></label>
        <div className="dialog-warning"><CircleAlert size={15} /> Demo-only request. This will not contact a database.</div>
        <button className="button button-primary dialog-submit" type="submit"><Plus size={15} /> Create local request</button>
      </form></div>}
    </div>
  );
}