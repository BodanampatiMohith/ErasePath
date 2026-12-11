import { lazy, Suspense, useEffect, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { LoginPage } from '../features/auth/LoginPage';
import { useAuthStore } from '../features/auth/authStore';
import { api } from '../services/api';

const AuditPage       = lazy(() => import('../features/audit/AuditPage').then((m) => ({ default: m.AuditPage })));
const DashboardPage   = lazy(() => import('../features/dashboard/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const DataMapPage     = lazy(() => import('../features/data-map/DataMapPage').then((m) => ({ default: m.DataMapPage })));
const ExecutionPage   = lazy(() => import('../features/executions/ExecutionPage').then((m) => ({ default: m.ExecutionPage })));
const RequestsPage    = lazy(() => import('../features/requests/RequestsPage').then((m) => ({ default: m.RequestsPage })));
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
  const { setAuth, enterDemoMode } = useAuthStore();

  useEffect(() => {
    // Step 1: check if the API is reachable at all
    api.get('/health', { timeout: 3000 })
      .then(() => {
        // API is online — try to restore session from refresh cookie
        return api.post('/auth/refresh')
          .then(({ data }) => setAuth(data.accessToken, data.user))
          .catch(() => {
            // API online but no valid session → show login page (do nothing)
          });
      })
      .catch(() => {
        // API offline (Docker not running etc.) → enter demo mode automatically
        enterDemoMode();
      })
      .finally(() => setBootstrapped(true));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!bootstrapped) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <p className="page-loading">Connecting…</p>
      </div>
    );
  }

  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<ProtectedRoute><AppShell /></ProtectedRoute>}>
        <Route index element={<Suspense fallback={<Loading />}><DashboardPage /></Suspense>} />
        <Route path="sources"      element={<Suspense fallback={<Loading />}><DataSourcesPage /></Suspense>} />
        <Route path="map"          element={<Suspense fallback={<Loading />}><DataMapPage /></Suspense>} />
        <Route path="requests"     element={<Suspense fallback={<Loading />}><RequestsPage /></Suspense>} />
        <Route path="executions"   element={<Suspense fallback={<Loading />}><ExecutionPage /></Suspense>} />
        <Route path="verification" element={<Suspense fallback={<Loading />}><VerificationPage /></Suspense>} />
        <Route path="audit"        element={<Suspense fallback={<Loading />}><AuditPage /></Suspense>} />
        <Route path="*"            element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
