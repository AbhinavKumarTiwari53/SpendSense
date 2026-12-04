import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ArthLogo } from '../components/ArthLogo';
import { UiIcon } from '../components/UiIcon';
import { ThemeToggleButton } from '../components/ThemeToggle';

export default function LoginPage() {
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialMode = searchParams.get('mode') === 'signup' ? 'register' : 'login';

  const [tab, setTab] = useState(initialMode);
  const [form, setForm] = useState({ email: '', password: '', displayName: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user) navigate('/');
  }, [user, navigate]);

  const handleChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (tab === 'login') {
        await login(form.email, form.password);
      } else {
        if (form.password.length < 8) {
          setError('Password must be at least 8 characters');
          setLoading(false);
          return;
        }
        await register(form.email, form.password, form.displayName);
      }
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.error || 'Authentication failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="ss-login-page" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--bg-canvas)', color: 'var(--text-primary)', boxSizing: 'border-box' }}>
      <style>{`
        .ss-login-page .ss-input:focus { border-color: var(--border-strong) !important; }
        .ss-login-sidebar { position: relative; top: 0; width: 100%; height: auto; flex-shrink: 0; display: flex; flex-direction: row; justify-content: space-between; align-items: center; padding: 24px 48px; background: var(--bg-surface); border-bottom: 1px solid var(--border-hairline); }
        .ss-login-header-actions { display: flex; align-items: center; gap: 10px; }
        .ss-login-header-actions .ss-theme-toggle:hover { background: var(--bg-surface-subtle) !important; }
        .ss-login-content { flex: 1; min-width: 0; display: flex; flex-direction: column; justify-content: space-between; padding: 24px; }
        .ss-login-back { display: inline-flex; align-items: center; gap: 6px; padding: 10px 12px; border: 1px solid var(--border-hairline); border-radius: 8px; color: var(--text-primary); font-size: 14px; font-weight: 500; }
        @media (max-width: 767px) {
          .ss-login-sidebar { padding: 16px; }
          .ss-login-content { padding: 16px; }
          .ss-login-layout { grid-template-columns: 1fr !important; gap: 24px !important; }
          .ss-login-card { padding: 24px !important; border-radius: 12px !important; }
        }
      `}</style>
      <header className="ss-login-sidebar">
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10, color: 'var(--text-primary)' }}>
          <span style={{ display: 'inline-flex' }}>
            <ArthLogo variant="full" height={28} />
          </span>
          <span style={{ fontSize: 18, fontWeight: 600, letterSpacing: '-0.02em' }}>Ledger</span>
        </div>
        <div className="ss-login-header-actions">
          <ThemeToggleButton />
          <Link to="/" className="ss-login-back">
            <span>&larr;</span> Back to Home
          </Link>
        </div>
      </header>

      <div className="ss-login-content">
      {/* Main 2-column Auth Section */}
      <main style={{ maxWidth: 1040, width: '100%', margin: 'auto', padding: '24px 16px', boxSizing: 'border-box' }}>
        <div className="ss-login-layout" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 48, alignItems: 'center' }}>
          {/* Left Branding Column */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24, color: 'var(--text-primary)' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ display: 'inline-flex' }}>
                  <ArthLogo variant="full" height={32} />
                </span>
                <span style={{ color: 'var(--text-secondary)', fontSize: 12 }}>Ledger Minimal</span>
              </div>
              <h2 style={{ fontSize: 28, fontWeight: 500, letterSpacing: '-0.02em', lineHeight: 1.15, color: 'var(--text-primary)', margin: 0 }}>
                An intentional personal ledger designed for clarity and precision.
              </h2>
              <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6, margin: 0 }}>
                Disciplined tracking without financial noise. Built for individuals who demand exact accounting, zero telemetry, and complete data privacy.
              </p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {[
                { icon: 'wallet', title: 'Integer Accounting', desc: 'Financial amounts stored strictly in whole paise to eliminate floating-point rounding errors.' },
                { icon: 'scale', title: 'Cash Flow & People Ledger', desc: 'Real-time categorization, necessity analysis, and debt tracking kept strictly separated.' },
                { icon: 'lock', title: 'Local MongoDB Sovereignty', desc: 'Your financial data stays on your local MongoDB instance protected by bcrypt and JWT.' },
              ].map((item) => (
                <div key={item.title} style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                  <div className="font-mono" style={{ width: 26, height: 26, borderRadius: 4, background: 'var(--bg-surface-subtle)', border: '1px solid var(--border-hairline)', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, flexShrink: 0, marginTop: 2, filter: 'grayscale(1)' }}>
                    <UiIcon name={item.icon} size={16} />
                  </div>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{item.title}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.5 }}>{item.desc}</div>
                  </div>
                </div>
              ))}
            </div>

            <div className="font-mono" style={{ padding: 16, fontSize: 12, display: 'flex', flexDirection: 'column', gap: 8, background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)', borderRadius: 12, color: 'var(--text-primary)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--text-secondary)', borderBottom: '1px solid var(--border-hairline)', paddingBottom: 6, textTransform: 'uppercase' }}>
                <span>Ledger Architecture</span>
                <span>Invariant Specification</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Precision</span>
                <span>Integer paise (1 INR = 100 paise)</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Balances</span>
                <span>Cash &amp; Online segregated snapshot</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Storage</span>
                <span>Local MongoDB + JWT Isolation</span>
              </div>
            </div>
          </div>

          {/* Right Auth Card */}
          <div style={{ maxWidth: 420, width: '100%', margin: '0 auto' }}>
            <div className="ss-login-card" style={{ maxWidth: 420, width: '100%', boxSizing: 'border-box', padding: 24, background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)', borderRadius: 12, color: 'var(--text-primary)' }}>
              <div style={{ display: 'flex', borderBottom: '1px solid var(--border-hairline)', marginBottom: 20 }}>
                <button
                  type="button"
                  onClick={() => { setTab('login'); setError(''); }}
                  style={{
                    flex: 1, padding: '10px 0', background: 'none', border: 'none', cursor: 'pointer',
                    fontSize: 13, fontWeight: 600,
                    color: tab === 'login' ? 'var(--text-primary)' : 'var(--text-secondary)',
                    borderBottom: tab === 'login' ? '2px solid var(--action-primary-bg)' : '2px solid transparent',
                  }}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => { setTab('register'); setError(''); }}
                  style={{
                    flex: 1, padding: '10px 0', background: 'none', border: 'none', cursor: 'pointer',
                    fontSize: 13, fontWeight: 600,
                    color: tab === 'register' ? 'var(--text-primary)' : 'var(--text-secondary)',
                    borderBottom: tab === 'register' ? '2px solid var(--action-primary-bg)' : '2px solid transparent',
                  }}
                >
                  Create Account
                </button>
              </div>

              {error && <div className="ss-alert-error" style={{ color: '#f87171', background: 'transparent', border: 'none' }}>{error}</div>}

              <form onSubmit={handleSubmit}>
                {tab === 'register' && (
                  <div className="ss-form-group">
                    <label className="ss-label" style={{ color: 'var(--text-muted)', fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block', marginBottom: 6 }}>Display Name</label>
                    <input name="displayName" className="ss-input" style={{ width: '100%', boxSizing: 'border-box', padding: '12px 16px', background: 'var(--bg-canvas)', border: '1px solid var(--border-hairline)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 14, marginBottom: 16, outline: 'none' }} placeholder="Your name" value={form.displayName} onChange={handleChange} />
                  </div>
                )}
                <div className="ss-form-group">
                  <label className="ss-label" style={{ color: 'var(--text-muted)', fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block', marginBottom: 6 }}>{tab === 'login' ? 'Email or Username' : 'Email'}</label>
                  <input
                    name="email"
                    type={tab === 'login' ? 'text' : 'email'}
                    className="ss-input"
                    style={{ width: '100%', boxSizing: 'border-box', padding: '12px 16px', background: 'var(--bg-canvas)', border: '1px solid var(--border-hairline)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 14, marginBottom: 16, outline: 'none' }}
                    placeholder="you@example.com"
                    value={form.email}
                    onChange={handleChange}
                    required
                  />
                </div>
                <div className="ss-form-group">
                  <label className="ss-label" style={{ color: 'var(--text-muted)', fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block', marginBottom: 6 }}>Password</label>
                  <input
                    name="password"
                    type="password"
                    className="ss-input"
                    style={{ width: '100%', boxSizing: 'border-box', padding: '12px 16px', background: 'var(--bg-canvas)', border: '1px solid var(--border-hairline)', borderRadius: 8, color: 'var(--text-primary)', fontSize: 14, marginBottom: 16, outline: 'none' }}
                    placeholder={tab === 'register' ? 'Min. 8 characters' : '••••••••'}
                    value={form.password}
                    onChange={handleChange}
                    required
                  />
                </div>
                <button type="submit" className="ss-btn ss-btn-primary" style={{ width: '100%', padding: '12px 20px', background: 'var(--action-primary-bg)', color: 'var(--action-primary-fg)', borderRadius: 8, fontWeight: 500, fontSize: 14, marginTop: 8, border: 'none' }} disabled={loading}>
                  {loading ? 'Please wait...' : tab === 'login' ? 'Sign In to Ledger' : 'Create Account'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </main>

      <footer className="font-mono" style={{ padding: '18px 16px', textAlign: 'center', fontSize: 12, color: 'var(--text-muted)' }}>
        SpendSense · Ledger Minimal · Confidential &amp; Sovereign
      </footer>
      </div>
    </div>
  );
}
