import { create } from 'zustand';
import { demoRelations, initialRequests } from '../../domain/demoData';

export interface SourceItem {
  id: number;
  name: string;
  host: string;
  databaseName: string;
  status: 'Ready' | 'Needs connection' | 'Connected' | 'Connection failed';
}

export interface RequestItem {
  id: string;
  subject: string;
  source: string;
  status: 'Awaiting approval' | 'Plan ready' | 'Approved' | 'Verified';
  created: string;
}

interface DemoState {
  sources: SourceItem[];
  requests: RequestItem[];
  approvedRelations: string[];
  addSource: (source: Omit<SourceItem, 'id' | 'status'>) => void;
  setSourceStatus: (id: number, status: SourceItem['status']) => void;
  addRequest: (subject: string) => void;
  setRequestStatus: (id: string, status: RequestItem['status']) => void;
  approveRelation: (id: string) => void;
}

export const useDemoStore = create<DemoState>((set) => ({
  sources: [{ id: 1, name: 'Demo MySQL', host: 'localhost:3308', databaseName: 'erasepath_demo', status: 'Ready' }],
  requests: initialRequests,
  approvedRelations: demoRelations.filter((relation) => relation.type === 'FOREIGN_KEY').map((relation) => relation.id),
  addSource: (source) => set((state) => ({ sources: [...state.sources, { ...source, id: Date.now(), status: 'Needs connection' }] })),
  setSourceStatus: (id, status) => set((state) => ({ sources: state.sources.map((source) => source.id === id ? { ...source, status } : source) })),
  addRequest: (subject) => set((state) => ({
    requests: [{ id: `ER-${2049 + Math.max(0, state.requests.length - initialRequests.length)}`, subject, source: 'Demo MySQL', status: 'Awaiting approval', created: 'Just now' }, ...state.requests],
  })),
  setRequestStatus: (id, status) => set((state) => ({ requests: state.requests.map((request) => request.id === id ? { ...request, status } : request) })),
  approveRelation: (id) => set((state) => ({ approvedRelations: [...new Set([...state.approvedRelations, id])] })),
}));