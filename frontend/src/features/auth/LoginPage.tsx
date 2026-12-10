import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { LockKeyhole } from 'lucide-react';
import { api } from '../../services/api';
import { useAuthStore } from './authStore';

export function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/login', { email, password });
      useAuthStore.getState().setAuth(data.accessToken, data.user);
      navigate('/', { replace: true });
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      setError(msg === 'INVALID_CREDENTIALS' ? 'Invalid email or password.' : 'Sign in failed. Try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem' }}>
      <form
        className="glass-panel"
        onSubmit={submit}
        style={{ width: '100%', maxWidth: 400, padding: '2.5rem', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 36, height: 36, borderRadius: 8, background: 'rgba(169,160,255,0.15)', color: 'var(--color-violet, #a9a0ff)' }}>
            <LockKeyhole size={18} />
          </span>
          <div>
            <p className="eyebrow" style={{ margin: 0, fontSize: '0.65rem' }}>ERASEPATH</p>
            <h1 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 600 }}>Sign in</h1>
          </div>
        </div>
        <label style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', fontSize: '0.8rem', color: 'var(--color-muted, #8a8899)' }}>
          Email
          <input autoFocus required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="operator@demo.test" />
        </label>
        <label style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', fontSize: '0.8rem', color: 'var(--color-muted, #8a8899)' }}>
          Password
          <input required type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        {error && <p style={{ margin: 0, color: '#ff6b6b', fontSize: '0.8rem' }} role="alert">{error}</p>}
        <button className="button button-primary" type="submit" disabled={loading}>
          {loading ? 'Signing in…' : 'Sign in'}
        </button>
        <p style={{ margin: 0, fontSize: '0.72rem', color: 'var(--color-muted, #8a8899)', textAlign: 'center' }}>
          Demo: admin@demo.test / DemoPass#12345
        </p>
      </form>
    </div>
  );
}
