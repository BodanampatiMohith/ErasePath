import { useMemo, useState, type ReactNode } from 'react';
import { ReactFlow, Background, Controls, MarkerType, Position, type Edge, type Node } from '@xyflow/react';
import dagre from '@dagrejs/dagre';
import { Check, Fingerprint, Filter, GitFork, Search, ShieldCheck, Sparkles } from 'lucide-react';
import { PageHeading } from '../../components/ui/PageHeading';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { demoRelations, demoTables } from '../../domain/demoData';
import { useDemoStore } from '../demo/demoStore';

interface GraphNodeData extends Record<string, unknown> {
  label: ReactNode;
  detail: string;
  piiCount: number;
  tableId: string;
}

const nodeWidth = 206;
const nodeHeight = 76;

function layoutGraph(nodes: Node<GraphNodeData>[], edges: Edge[]) {
  const graph = new dagre.graphlib.Graph();
  graph.setGraph({ rankdir: 'LR', nodesep: 28, ranksep: 98, marginx: 35, marginy: 40 });
  graph.setDefaultEdgeLabel(() => ({}));
  nodes.forEach((node) => graph.setNode(node.id, { width: nodeWidth, height: nodeHeight }));
  edges.forEach((edge) => graph.setEdge(edge.source, edge.target));
  dagre.layout(graph);
  return nodes.map((node) => {
    const point = graph.node(node.id);
    return { ...node, position: { x: point.x - nodeWidth / 2, y: point.y - nodeHeight / 2 } };
  });
}

export function DataMapPage() {
  const [selectedId, setSelectedId] = useState('users');
  const [filter, setFilter] = useState('All tables');
  const [search, setSearch] = useState('');
  const approvedRelations = useDemoStore((state) => state.approvedRelations);
  const approveRelation = useDemoStore((state) => state.approveRelation);
  const selectedTable = demoTables.find((table) => table.id === selectedId) ?? demoTables[0];
  const pending = demoRelations.filter((relation) => relation.type === 'INFERRED' && !approvedRelations.includes(relation.id));

  const { nodes, edges } = useMemo(() => {
    const matching = demoTables.filter((table) => {
      const matchesSearch = table.name.toLowerCase().includes(search.toLowerCase());
      const matchesFilter = filter !== 'PII only' || table.columns.some((column) => column.pii);
      return matchesSearch && matchesFilter;
    });
    const ids = new Set(matching.map((table) => table.id));
    const visibleRelations = demoRelations.filter((relation) => ids.has(relation.from) && ids.has(relation.to));
    const graphNodes: Node<GraphNodeData>[] = matching.map((table) => ({
      id: table.id,
      type: 'default',
      position: { x: 0, y: 0 },
      sourcePosition: Position.Right,
      targetPosition: Position.Left,
      data: {
        label: <div className="schema-node-content"><div className="schema-node-title"><strong>{table.name}</strong><span>{table.engine}</span></div><div className="schema-node-meta"><span>{table.columns.length} columns</span><i>{table.columns.filter((column) => column.pii).length} PII</i></div></div>,
        detail: `${table.columns.length} columns · ${table.engine}`,
        piiCount: table.columns.filter((column) => column.pii).length,
        tableId: table.id,
      },
      className: `schema-node ${table.columns.some((column) => column.pii) ? 'schema-node-pii' : ''} ${selectedId === table.id ? 'schema-node-selected' : ''}`,
    }));
    const graphEdges: Edge[] = visibleRelations.map((relation) => ({
      id: relation.id,
      source: relation.from,
      target: relation.to,
      type: 'smoothstep',
      label: relation.label,
      animated: relation.type === 'INFERRED',
      markerEnd: { type: MarkerType.ArrowClosed, color: relation.type === 'INFERRED' ? '#a9a0ff' : '#757483' },
      style: relation.type === 'INFERRED' ? { stroke: '#9a8fff', strokeDasharray: '5 5', strokeWidth: 1.5 } : { stroke: '#62616e', strokeWidth: 1.2 },
      labelStyle: { fill: '#c6c3d7', fontSize: 10, fontFamily: 'var(--font-mono)' },
      labelBgStyle: { fill: '#1a1a20', fillOpacity: 0.94 },
      labelBgPadding: [5, 4] as [number, number],
    }));
    return { nodes: layoutGraph(graphNodes, graphEdges), edges: graphEdges };
  }, [filter, search, selectedId]);

  return (
    <div className="page-stack map-page">
      <PageHeading eyebrow="DISCOVERY / SCHEMA TOPOLOGY" title="Data Map" description="Foreign-key lineage and inferred links across the synthetic demo schema." action={<span className="map-snapshot-pill"><span className="status-dot status-dot-green" /> 9 TABLES MAPPED</span>} />
      <div className="map-toolbar glass-panel">
        <label className="search-field"><Search size={15} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Filter tables..." aria-label="Filter tables" /></label>
        <div className="segmented-control" role="group" aria-label="Filter table view">
          {['All tables', 'PII only'].map((name) => <button key={name} className={filter === name ? 'segment-active' : ''} onClick={() => setFilter(name)}>{name === 'All tables' ? <GitFork size={14} /> : <Filter size={14} />}{name}</button>)}
        </div>
        <span className="toolbar-spacer" />
        <span className="map-legend"><i className="legend-line" />Foreign key</span><span className="map-legend"><i className="legend-line legend-inferred" />Inferred</span>
      </div>

      <div className="map-workspace">
        <section className="graph-frame glass-panel" aria-label="Database relationship graph">
          <div className="graph-caption"><span><span className="status-dot" />ERASEPATH_DEMO <i>/</i> SCHEMA GRAPH</span><span>10 relationships <i>·</i> interactive</span></div>
          <ReactFlow nodes={nodes} edges={edges} fitView fitViewOptions={{ padding: 0.18 }} nodesDraggable={false} nodesConnectable={false} onNodeClick={(_event, node) => setSelectedId(node.id)}>
            <Background color="#88869a" gap={22} size={1} />
            <Controls showInteractive={false} />
          </ReactFlow>
          <div className="graph-footer"><span>Parent <ArrowText /> child traversal</span><span>Pan to explore <i>·</i> Scroll to zoom</span></div>
        </section>

        <aside className="inspector glass-panel">
          <div className="inspector-heading"><div><p className="eyebrow"><span className="eyebrow-rule" />TABLE INSPECTOR</p><h2>{selectedTable.name}</h2></div><span className="engine-tag">MYSQL 8</span></div>
          <div className="inspector-meta"><span><strong>{selectedTable.columns.length}</strong> columns</span><span><strong>{selectedTable.rows?.toLocaleString() ?? '—'}</strong> rows</span></div>
          <div className="column-heading"><span>COLUMN</span><span>TYPE / CLASSIFICATION</span></div>
          <div className="column-list">
            {selectedTable.columns.map((column) => <div className="column-item" key={column.name}>
              <span className="column-name">{column.pii && <Fingerprint size={13} />}{column.name}</span>
              <span className="column-class"><small>{column.type}</small>{column.pii && <StatusBadge tone={column.pii === 'OTHER' ? 'warning' : 'violet'}>{column.pii}</StatusBadge>}</span>
            </div>)}
          </div>
          <div className="inspector-rule" />
          <div className="inspector-integrity"><ShieldCheck size={16} /><span>Human review required<small>Classification confidence is a suggestion, not an execution instruction.</small></span></div>
        </aside>
      </div>

      <section className="glass-panel inferred-panel">
        <div className="inferred-heading"><div><p className="eyebrow"><span className="eyebrow-rule eyebrow-rule-amber" />INFERRED RELATIONSHIPS</p><h2>Review hidden links</h2></div><StatusBadge tone={pending.length ? 'warning' : 'success'}>{pending.length ? `${pending.length} NEED REVIEW` : 'ALL REVIEWED'}</StatusBadge></div>
        {pending.length ? <div className="inferred-list">{pending.map((relation) => (
          <div className="inferred-row" key={relation.id}>
            <span className="inferred-icon"><Sparkles size={15} /></span><span className="inferred-path"><strong>{relation.to}.{relation.id.includes('email') ? 'customer_email' : 'shipping_phone'}</strong><i>→</i><strong>{relation.from}.{relation.id.includes('email') ? 'email' : 'phone'}</strong><small>Value containment match · {Math.round(relation.confidence * 100)}% confidence</small></span>
            <button className="button button-secondary button-compact" onClick={() => approveRelation(relation.id)}><Check size={14} /> Approve link</button>
          </div>
        ))}</div> : <p className="empty-note">All inferred relationships have been reviewed in this session.</p>}
        <p className="demo-disclaimer">Approvals here are session-local. They are not written to the platform database.</p>
      </section>
    </div>
  );
}

function ArrowText() {
  return <span className="inline-arrow" aria-hidden="true">→</span>;
}