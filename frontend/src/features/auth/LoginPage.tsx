import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Activity, LockKeyhole } from 'lucide-react';
import { api } from '../../services/api';
import { useAuthStore } from './authStore';

export function LoginPage() {
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [error, setError]       = useState('');
  const [loading, setLoading]   = useState(false);
  const [apiOnline, setApiOnline] = useState<boolean | null>(null);
  const navigate = useNavigate();
  const { setAuth, enterDemoMode } = useAuthStore();

  // Check API health on mount so we can show the right message
  useEffect(() => {
    api.get('/health', { timeout: 3000 })
      .then(() => setApiOnline(true))
      .catch(() => setApiOnline(false));
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/login', { email, password });
      setAuth(data.accessToken, data.user);
      navigate('/', { replace: true });
    } catch (err: unknown) {
      const status  = (err as { response?: { status?: number } })?.response?.status;
      const code    = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      const isNetwork = !status; // no response object = network/timeout error
      if (isNetwork || apiOnline === false) {
        setError('Cannot reach the API. Start the backend or use Demo Mode below.');
      } else if (code === 'INVALID_CREDENTIALS') {
        setError('Invalid email or password.');
      } else {
        setError('Sign in failed — check the console for details.');
      }
    } finally {
      setLoading(false);
    }
  }

  function goDemo() {
    enterDemoMode();
    navigate('/', { replace: true });
  }

  const inputStyle: React.CSSProperties = {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.4rem',
    fontSize: '0.8rem',
    color: 'var(--color-muted, #8a8899)',
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem', background: 'var(--color-bg, #0f0e14)' }}>
      <div style={{ width: '100%', maxWidth: 420, display: 'flex', flexDirection: 'column', gap: '1rem' }}>

        {/* API status banner */}
        {apiOnline === false && (
          <div style={{ padding: '0.75rem 1rem', borderRadius: 8, background: 'rgba(255,180,50,0.08)', border: '1px solid rgba(255,180,50,0.25)', fontSize: '0.78rem', color: '#ffb432', display: 'flex', gap: '0.5rem', alignItems: 'flex-start' }}>
            <Activity size={14} style={{ marginTop: 1, flexShrink: 0 }} />
            <span>
              <strong>API is offline.</strong> Docker Compose and the backend are not running.
              You can still explore the app in Demo Mode below.
            </span>
          </div>
        )}

        <form
          className="glass-panel"
          onSubmit={submit}
          style={{ padding: '2.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}
        >
          {/* Header */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 36, height: 36, borderRadius: 8, background: 'rgba(169,160,255,0.15)', color: '#a9a0ff', flexShrink: 0 }}>
              <LockKeyhole size={18} />
            </span>
            <div>
              <p style={{ margin: 0, fontSize: '0.6rem', letterSpacing: '0.08em', opacity: 0.5, textTransform: 'uppercase', fontFamily: 'var(--font-mono)' }}>ERASEPATH</p>
              <h1 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 600 }}>Sign in</h1>
            </div>
          </div>

          <label style={inputStyle}>
            Email
            <input
              autoFocus
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@demo.test"
              disabled={loading}
            />
          </label>

          <label style={inputStyle}>
            Password
            <input
              required
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="DemoPass#12345"
              disabled={loading}
            />
          </label>

          {error && (
            <p style={{ margin: 0, color: '#ff6b6b', fontSize: '0.78rem', lineHeight: 1.4 }} role="alert">
              {error}
            </p>
          )}

          <button
            className="button button-primary"
            type="submit"
            disabled={loading || apiOnline === false}
            style={{ marginTop: '0.25rem' }}
          >
            {loading ? 'Signing in…' : 'Sign in'}
          </button>

          {/* Demo credentials hint — only when API looks reachable */}
          {apiOnline !== false && (
            <p style={{ margin: 0, fontSize: '0.72rem', color: 'var(--color-muted, #8a8899)', textAlign: 'center' }}>
              Demo credentials: <code style={{ opacity: 0.8 }}>admin@demo.test</code> / <code style={{ opacity: 0.8 }}>DemoPass#12345</code>
              <br />
              <span style={{ opacity: 0.6 }}>(requires the backend + DB to be running)</span>
            </p>
          )}
        </form>

        {/* Demo mode card — always visible */}
        <div
          className="glass-panel"
          style={{ padding: '1.25rem 1.5rem', display: 'flex', alignItems: 'center', gap: '1rem' }}
        >
          <div style={{ flex: 1 }}>
            <strong style={{ fontSize: '0.85rem' }}>Demo Mode</strong>
            <p style={{ margin: '0.2rem 0 0', fontSize: '0.75rem', opacity: 0.6 }}>
              Explore the UI with synthetic fixture data. No backend required.
            </p>
          </div>
          <button
            className="button button-secondary"
            type="button"
            onClick={goDemo}
            style={{ whiteSpace: 'nowrap', flexShrink: 0 }}
          >
            Open demo
          </button>
        </div>
      </div>
    </div>
  );
}
