import { useMemo, useState, type ReactNode } from 'react';
import { ReactFlow, Background, Controls, MarkerType, Position, type Edge, type Node } from '@xyflow/react';
import dagre from '@dagrejs/dagre';
import { Check, Fingerprint, Filter, GitFork, Search, ShieldCheck, Sparkles } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { PageHeading } from '../../components/ui/PageHeading';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { demoRelations, demoTables } from '../../domain/demoData';
import { useDemoStore } from '../demo/demoStore';
import { api } from '../../services/api';

interface ApiTableSummary { id: number; tableName: string; rowCount: number; columnCount: number; piiCount: number; }
interface ApiColumnDetail { id: number; columnName: string; dataType: string; classification: { piiType: string; confidence: number } | null; }
interface ApiTableDetail { id: number; tableName: string; rowCount: number; columns: ApiColumnDetail[]; }
interface ApiRelation { id: number; type: string; confidence: number; approved: boolean; childTable: string; childColumn: string; parentTable: string; parentColumn: string; }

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
  const qc = useQueryClient();
  const [selectedId, setSelectedId] = useState('users');
  const [filter, setFilter] = useState('All tables');
  const [search, setSearch] = useState('');

  // Demo store (fallback)
  const approvedDemoRelations = useDemoStore((state) => state.approvedRelations);
  const approveDemoRelation = useDemoStore((state) => state.approveRelation);

  // API data
  const { data: sourcesData } = useQuery<{ sources: { id: number; name: string; databaseName: string | null }[] }>({
    queryKey: ['sources'], queryFn: () => api.get('/sources').then((r) => r.data), retry: false,
  });
  const sourceId = sourcesData?.sources[0]?.id ?? null;
  const dbName = sourcesData?.sources[0]?.databaseName ?? 'ERASEPATH_DEMO';

  const { data: tablesData } = useQuery<{ tables: ApiTableSummary[] }>({
    queryKey: ['tables', sourceId],
    queryFn: () => api.get(`/sources/${sourceId}/tables`).then((r) => r.data),
    enabled: !!sourceId, retry: false,
  });
  const { data: relationsData } = useQuery<{ relations: ApiRelation[] }>({
    queryKey: ['relations', sourceId],
    queryFn: () => api.get(`/sources/${sourceId}/relations`).then((r) => r.data),
    enabled: !!sourceId, retry: false,
  });

  // Find table id by name for detail fetch
  const apiTables = tablesData?.tables ?? [];
  const selectedApiTable = apiTables.find((t) => t.tableName === selectedId);

  const { data: tableDetailData } = useQuery<{ table: ApiTableDetail }>({
    queryKey: ['table-detail', sourceId, selectedApiTable?.id],
    queryFn: () => api.get(`/sources/${sourceId}/tables/${selectedApiTable!.id}`).then((r) => r.data),
    enabled: !!sourceId && !!selectedApiTable?.id, retry: false,
  });

  const approveMutation = useMutation({
    mutationFn: (relationId: number) => api.post(`/sources/${sourceId}/relations/${relationId}/approve`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['relations', sourceId] }),
  });

  const liveMode = !!tablesData;
  const apiRelations = relationsData?.relations ?? [];

  // Pending inferred relations
  const pendingInferred = liveMode
    ? apiRelations.filter((r) => r.type === 'INFERRED' && !r.approved)
    : demoRelations.filter((r) => r.type === 'INFERRED' && !approvedDemoRelations.includes(r.id));

  const { nodes, edges } = useMemo(() => {
    if (liveMode) {
      // Build graph from API data
      const matching = apiTables.filter((t) => {
        const matchesSearch = t.tableName.toLowerCase().includes(search.toLowerCase());
        const matchesFilter = filter !== 'PII only' || t.piiCount > 0;
        return matchesSearch && matchesFilter;
      });
      const nameSet = new Set(matching.map((t) => t.tableName));
      const visibleRels = apiRelations.filter((r) => nameSet.has(r.childTable) && nameSet.has(r.parentTable));

      const graphNodes: Node<GraphNodeData>[] = matching.map((table) => ({
        id: table.tableName,
        type: 'default',
        position: { x: 0, y: 0 },
        sourcePosition: Position.Right,
        targetPosition: Position.Left,
        data: {
          label: (
            <div className="schema-node-content">
              <div className="schema-node-title"><strong>{table.tableName}</strong><span>MySQL 8</span></div>
              <div className="schema-node-meta"><span>{table.columnCount} columns</span><i>{table.piiCount} PII</i></div>
            </div>
          ),
          detail: `${table.columnCount} columns · MySQL 8`,
          piiCount: table.piiCount,
          tableId: table.tableName,
        },
        className: `schema-node ${table.piiCount > 0 ? 'schema-node-pii' : ''} ${selectedId === table.tableName ? 'schema-node-selected' : ''}`,
      }));

      const graphEdges: Edge[] = visibleRels.map((rel) => ({
        id: String(rel.id),
        source: rel.childTable,
        target: rel.parentTable,
        type: 'smoothstep',
        label: rel.childColumn,
        animated: rel.type === 'INFERRED',
        markerEnd: { type: MarkerType.ArrowClosed, color: rel.type === 'INFERRED' ? '#a9a0ff' : '#757483' },
        style: rel.type === 'INFERRED' ? { stroke: '#9a8fff', strokeDasharray: '5 5', strokeWidth: 1.5 } : { stroke: '#62616e', strokeWidth: 1.2 },
        labelStyle: { fill: '#c6c3d7', fontSize: 10, fontFamily: 'var(--font-mono)' },
        labelBgStyle: { fill: '#1a1a20', fillOpacity: 0.94 },
        labelBgPadding: [5, 4] as [number, number],
      }));

      return { nodes: layoutGraph(graphNodes, graphEdges), edges: graphEdges };
    }

    // Demo fallback
    const matching = demoTables.filter((table) => {
      const matchesSearch = table.name.toLowerCase().includes(search.toLowerCase());
      const matchesFilter = filter !== 'PII only' || table.columns.some((c) => c.pii);
      return matchesSearch && matchesFilter;
    });
    const ids = new Set(matching.map((t) => t.id));
    const visibleRelations = demoRelations.filter((r) => ids.has(r.from) && ids.has(r.to));
    const graphNodes: Node<GraphNodeData>[] = matching.map((table) => ({
      id: table.id,
      type: 'default',
      position: { x: 0, y: 0 },
      sourcePosition: Position.Right,
      targetPosition: Position.Left,
      data: {
        label: (
          <div className="schema-node-content">
            <div className="schema-node-title"><strong>{table.name}</strong><span>{table.engine}</span></div>
            <div className="schema-node-meta"><span>{table.columns.length} columns</span><i>{table.columns.filter((c) => c.pii).length} PII</i></div>
          </div>
        ),
        detail: `${table.columns.length} columns · ${table.engine}`,
        piiCount: table.columns.filter((c) => c.pii).length,
        tableId: table.id,
      },
      className: `schema-node ${table.columns.some((c) => c.pii) ? 'schema-node-pii' : ''} ${selectedId === table.id ? 'schema-node-selected' : ''}`,
    }));
    const graphEdges: Edge[] = visibleRelations.map((rel) => ({
      id: rel.id,
      source: rel.from,
      target: rel.to,
      type: 'smoothstep',
      label: rel.label,
      animated: rel.type === 'INFERRED',
      markerEnd: { type: MarkerType.ArrowClosed, color: rel.type === 'INFERRED' ? '#a9a0ff' : '#757483' },
      style: rel.type === 'INFERRED' ? { stroke: '#9a8fff', strokeDasharray: '5 5', strokeWidth: 1.5 } : { stroke: '#62616e', strokeWidth: 1.2 },
      labelStyle: { fill: '#c6c3d7', fontSize: 10, fontFamily: 'var(--font-mono)' },
      labelBgStyle: { fill: '#1a1a20', fillOpacity: 0.94 },
      labelBgPadding: [5, 4] as [number, number],
    }));
    return { nodes: layoutGraph(graphNodes, graphEdges), edges: graphEdges };
  }, [filter, search, selectedId, liveMode, apiTables, apiRelations]);

  // Inspector content
  const tableCount = liveMode ? apiTables.length : demoTables.length;
  const relationCount = liveMode ? apiRelations.length : demoRelations.length;

  // Build inspector panel data
  let inspectorName = selectedId;
  let inspectorRows: number | null = null;
  let inspectorColumns: { name: string; type: string; pii?: string }[] = [];

  if (liveMode && tableDetailData) {
    const td = tableDetailData.table;
    inspectorName = td.tableName;
    inspectorRows = td.rowCount;
    inspectorColumns = td.columns.map((c) => ({
      name: c.columnName, type: c.dataType.toUpperCase(),
      pii: c.classification?.piiType !== 'NON_PII' ? (c.classification?.piiType ?? undefined) : undefined,
    }));
  } else if (liveMode && selectedApiTable) {
    inspectorName = selectedApiTable.tableName;
    inspectorRows = selectedApiTable.rowCount;
    inspectorColumns = [];
  } else {
    const demo = demoTables.find((t) => t.id === selectedId) ?? demoTables[0];
    inspectorName = demo.name;
    inspectorRows = demo.rows;
    inspectorColumns = demo.columns.map((c) => ({ name: c.name, type: c.type, pii: c.pii }));
  }

  return (
    <div className="page-stack map-page">
      <PageHeading
        eyebrow="DISCOVERY / SCHEMA TOPOLOGY"
        title="Data Map"
        description="Foreign-key lineage and inferred links across the target schema."
        action={
          <span className="map-snapshot-pill">
            <span className={`status-dot ${liveMode ? 'status-dot-green' : 'status-dot-amber'}`} />
            {tableCount} TABLES {liveMode ? 'LIVE' : 'DEMO'}
          </span>
        }
      />

      <div className="map-toolbar glass-panel">
        <label className="search-field">
          <Search size={15} />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Filter tables…" aria-label="Filter tables" />
        </label>
        <div className="segmented-control" role="group" aria-label="Filter table view">
          {['All tables', 'PII only'].map((name) => (
            <button key={name} className={filter === name ? 'segment-active' : ''} onClick={() => setFilter(name)}>
              {name === 'All tables' ? <GitFork size={14} /> : <Filter size={14} />}{name}
            </button>
          ))}
        </div>
        <span className="toolbar-spacer" />
        <span className="map-legend"><i className="legend-line" />Foreign key</span>
        <span className="map-legend"><i className="legend-line legend-inferred" />Inferred</span>
      </div>

      <div className="map-workspace">
        <section className="graph-frame glass-panel" aria-label="Database relationship graph">
          <div className="graph-caption">
            <span><span className={`status-dot ${liveMode ? 'status-dot-green' : ''}`} />{dbName.toUpperCase()} <i>/</i> SCHEMA GRAPH</span>
            <span>{relationCount} relationships <i>·</i> interactive</span>
          </div>
          <ReactFlow
            nodes={nodes} edges={edges}
            fitView fitViewOptions={{ padding: 0.18 }}
            nodesDraggable={false} nodesConnectable={false}
            onNodeClick={(_event, node) => setSelectedId(node.id)}
          >
            <Background color="#88869a" gap={22} size={1} />
            <Controls showInteractive={false} />
          </ReactFlow>
          <div className="graph-footer">
            <span>Parent <span className="inline-arrow" aria-hidden="true">→</span> child traversal</span>
            <span>Pan to explore <i>·</i> Scroll to zoom</span>
          </div>
        </section>

        <aside className="inspector glass-panel">
          <div className="inspector-heading">
            <div><p className="eyebrow"><span className="eyebrow-rule" />TABLE INSPECTOR</p><h2>{inspectorName}</h2></div>
            <span className="engine-tag">MYSQL 8</span>
          </div>
          <div className="inspector-meta">
            <span><strong>{inspectorColumns.length || (selectedApiTable?.columnCount ?? '—')}</strong> columns</span>
            <span><strong>{inspectorRows?.toLocaleString() ?? '—'}</strong> rows</span>
          </div>
          <div className="column-heading"><span>COLUMN</span><span>TYPE / CLASSIFICATION</span></div>
          <div className="column-list">
            {inspectorColumns.length > 0
              ? inspectorColumns.map((col) => (
                  <div className="column-item" key={col.name}>
                    <span className="column-name">{col.pii && <Fingerprint size={13} />}{col.name}</span>
                    <span className="column-class">
                      <small>{col.type}</small>
                      {col.pii && <StatusBadge tone={col.pii === 'OTHER' ? 'warning' : 'violet'}>{col.pii}</StatusBadge>}
                    </span>
                  </div>
                ))
              : liveMode
                ? <p style={{ opacity: 0.5, fontSize: '0.8rem', margin: '0.5rem 0' }}>Click a table to inspect columns.</p>
                : null}
          </div>
          <div className="inspector-rule" />
          <div className="inspector-integrity">
            <ShieldCheck size={16} />
            <span>Human review required<small>Classification confidence is a suggestion, not an execution instruction.</small></span>
          </div>
        </aside>
      </div>

      <section className="glass-panel inferred-panel">
        <div className="inferred-heading">
          <div>
            <p className="eyebrow"><span className="eyebrow-rule eyebrow-rule-amber" />INFERRED RELATIONSHIPS</p>
            <h2>Review hidden links</h2>
          </div>
          <StatusBadge tone={pendingInferred.length ? 'warning' : 'success'}>
            {pendingInferred.length ? `${pendingInferred.length} NEED REVIEW` : 'ALL REVIEWED'}
          </StatusBadge>
        </div>

        {pendingInferred.length > 0 ? (
          <div className="inferred-list">
            {liveMode
              ? (pendingInferred as ApiRelation[]).map((rel) => (
                  <div className="inferred-row" key={rel.id}>
                    <span className="inferred-icon"><Sparkles size={15} /></span>
                    <span className="inferred-path">
                      <strong>{rel.childTable}.{rel.childColumn}</strong>
                      <i>→</i>
                      <strong>{rel.parentTable}.{rel.parentColumn}</strong>
                      <small>Value containment match · {Math.round(rel.confidence * 100)}% confidence</small>
                    </span>
                    <button
                      className="button button-secondary button-compact"
                      disabled={approveMutation.isPending}
                      onClick={() => approveMutation.mutate(rel.id)}
                    >
                      <Check size={14} /> Approve link
                    </button>
                  </div>
                ))
              : (pendingInferred as typeof demoRelations[number][]).map((rel) => (
                  <div className="inferred-row" key={rel.id}>
                    <span className="inferred-icon"><Sparkles size={15} /></span>
                    <span className="inferred-path">
                      <strong>{rel.to}.{rel.id.includes('email') ? 'customer_email' : 'shipping_phone'}</strong>
                      <i>→</i>
                      <strong>{rel.from}.{rel.id.includes('email') ? 'email' : 'phone'}</strong>
                      <small>Value containment match · {Math.round(rel.confidence * 100)}% confidence</small>
                    </span>
                    <button className="button button-secondary button-compact" onClick={() => approveDemoRelation(rel.id)}>
                      <Check size={14} /> Approve link
                    </button>
                  </div>
                ))}
          </div>
        ) : (
          <p className="empty-note">All inferred relationships have been reviewed.</p>
        )}

        {!liveMode && (
          <p className="demo-disclaimer">
            Showing demo data. Add a source and run a scan to see live inferred relationships.
          </p>
        )}
      </section>
    </div>
  );
}
