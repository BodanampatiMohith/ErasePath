import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';

const AuditPage = lazy(() => import('../features/audit/AuditPage').then((module) => ({ default: module.AuditPage })));
const DashboardPage = lazy(() => import('../features/dashboard/DashboardPage').then((module) => ({ default: module.DashboardPage })));
const DataMapPage = lazy(() => import('../features/data-map/DataMapPage').then((module) => ({ default: module.DataMapPage })));
const ExecutionPage = lazy(() => import('../features/executions/ExecutionPage').then((module) => ({ default: module.ExecutionPage })));
const RequestsPage = lazy(() => import('../features/requests/RequestsPage').then((module) => ({ default: module.RequestsPage })));
const DataSourcesPage = lazy(() => import('../features/sources/DataSourcesPage').then((module) => ({ default: module.DataSourcesPage })));
const VerificationPage = lazy(() => import('../features/verification/VerificationPage').then((module) => ({ default: module.VerificationPage })));

export default function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<Suspense fallback={<p className="page-loading">Loading workspace...</p>}><DashboardPage /></Suspense>} />
        <Route path="sources" element={<Suspense fallback={<p className="page-loading">Loading workspace...</p>}><DataSourcesPage /></Suspense>} />
        <Route path="map" element={<Suspense fallback={<p className="page-loading">Loading workspace...</p>}><DataMapPage /></Suspense>} />
        <Route path="requests" element={<Suspense fallback={<p className="page-loading">Loading workspace...</p>}><RequestsPage /></Suspense>} />
        <Route path="executions" element={<Suspense fallback={<p className="page-loading">Loading workspace...</p>}><ExecutionPage /></Suspense>} />
        <Route path="verification" element={<Suspense fallback={<p className="page-loading">Loading workspace...</p>}><VerificationPage /></Suspense>} />
        <Route path="audit" element={<Suspense fallback={<p className="page-loading">Loading workspace...</p>}><AuditPage /></Suspense>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}