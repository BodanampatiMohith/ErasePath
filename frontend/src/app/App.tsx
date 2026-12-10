import { lazy, Suspense, useEffect, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { LoginPage } from '../features/auth/LoginPage';
import { useAuthStore } from '../features/auth/authStore';
import { api } from '../services/api';

const AuditPage = lazy(() => import('../features/audit/AuditPage').then((m) => ({ default: m.AuditPage })));
const DashboardPage = lazy(() => import('../features/dashboard/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const DataMapPage = lazy(() => import('../features/data-map/DataMapPage').then((m) => ({ default: m.DataMapPage })));
const ExecutionPage = lazy(() => import('../features/executions/ExecutionPage').then((m) => ({ default: m.ExecutionPage })));
const RequestsPage = lazy(() => import('../features/requests/RequestsPage').then((m) => ({ default: m.RequestsPage })));
const DataSourcesPage = lazy(() => import('../features/sources/DataSourcesPage').then((m) => ({ default: m.DataSourcesPage })));
const VerificationPage = lazy(() => import('../features/verification/VerificationPage').then((m) => ({ default: m.VerificationPage })));

const Loading = () => <p className="page-loading">Loading workspace…</p>;

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const token = useAuthStore((state) => state.token);
  if (!token) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

export default function App() {
  const [bootstrapped, setBootstrapped] = useState(false);
  const setAuth = useAuthStore((state) => state.setAuth);

  useEffect(() => {
    api.post('/auth/refresh')
      .then(({ data }) => setAuth(data.accessToken, data.user))
      .catch(() => { /* not logged in */ })
      .finally(() => setBootstrapped(true));
  }, [setAuth]);

  if (!bootstrapped) return <Loading />;

  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<ProtectedRoute><AppShell /></ProtectedRoute>}>
        <Route index element={<Suspense fallback={<Loading />}><DashboardPage /></Suspense>} />
        <Route path="sources" element={<Suspense fallback={<Loading />}><DataSourcesPage /></Suspense>} />
        <Route path="map" element={<Suspense fallback={<Loading />}><DataMapPage /></Suspense>} />
        <Route path="requests" element={<Suspense fallback={<Loading />}><RequestsPage /></Suspense>} />
        <Route path="executions" element={<Suspense fallback={<Loading />}><ExecutionPage /></Suspense>} />
        <Route path="verification" element={<Suspense fallback={<Loading />}><VerificationPage /></Suspense>} />
        <Route path="audit" element={<Suspense fallback={<Loading />}><AuditPage /></Suspense>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
