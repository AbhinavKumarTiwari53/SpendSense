import React from 'react';
import { Link } from 'react-router-dom';
import { ArthLogo } from '../components/ArthLogo';
import { ThemeToggleButton } from '../components/ThemeToggle';
import { UiIcon } from '../components/UiIcon';

const pageFont = '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
const headingFont = '"Space Grotesk", "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';

const features = [
  { icon: 'wallet', title: 'Integer Paise Math', desc: 'Zero floating-point rounding errors across your entire ledger.' },
  { icon: 'scale', title: 'Cash & Online Split', desc: 'Segregated wallet & bank/UPI balances with instant transfers.' },
  { icon: 'users', title: 'People & Settlements', desc: 'Track who owes you and who you owe with partial settlements.' },
  { icon: 'fileText', title: 'CSV Import & Tax', desc: 'Parse bank statements and compare Old vs New Indian tax regimes.' },
];

const stats = [
  ['10k+', 'TRANSACTIONS'],
  ['3 sec', 'TO LOG'],
  ['100%', 'PRIVATE'],
  ['24/7', 'ACCESSIBLE'],
];

const kickerStyle = {
  fontSize: 11,
  letterSpacing: '0.15em',
  color: 'var(--text-muted)',
  textTransform: 'uppercase',
  fontFamily: pageFont,
};

const mutedText = { color: 'var(--text-secondary)', fontFamily: pageFont };

export default function UnauthenticatedHome() {
  return (
    <div style={{
      minHeight: '100vh',
      width: '100%',
      maxWidth: '100vw',
      overflowX: 'hidden',
      boxSizing: 'border-box',
      background: 'var(--bg-canvas)',
      color: 'var(--text-primary)',
      fontFamily: pageFont,
      transition: 'background-color 0.2s ease, color 0.2s ease',
    }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@300;400;500;600;700&family=Inter:wght@300;400;500;600;700&display=swap');
        @keyframes sheen { 0%, 100% { background-position: 0% 50%; } 50% { background-position: 100% 50%; } }
        @keyframes pulse { 0%, 100% { opacity: 0.6; transform: scale(1); } 50% { opacity: 1; transform: scale(1.05); } }
        @keyframes statusPulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }
        .ss-theme-toggle:hover { background: var(--bg-surface-subtle) !important; }
        @media (max-width: 767px) {
          .ss-public-header { padding: 16px !important; gap: 12px; }
          .ss-public-header nav { gap: 8px !important; }
          .ss-public-content { width: 100%; }
          .ss-public-main { padding: 0 16px !important; }
          .ss-public-hero { grid-template-columns: 1fr !important; gap: 32px !important; padding: 32px 0 !important; min-height: auto !important; }
          .ss-public-hero-art { height: 320px !important; }
          .ss-public-features { grid-template-columns: 1fr !important; }
          .ss-public-padded { padding: 32px 16px !important; }
          .ss-public-steps { grid-template-columns: 1fr !important; grid-template-rows: auto !important; }
          .ss-public-steps > * { grid-column: span 1 !important; grid-row: auto !important; }
          .ss-public-philosophy { grid-template-columns: 1fr !important; gap: 32px !important; }
          .ss-public-stats { grid-template-columns: 1fr 1fr !important; }
          .ss-public-cta-card { padding: 48px 20px !important; }
          .ss-public-footer { padding: 24px 16px !important; }
        }
      `}</style>
      <div aria-hidden="true" style={{ position: 'fixed', inset: 0, background: 'radial-gradient(ellipse 1200px 800px at 50% 300px, rgba(255,255,255,0.03) 0%, transparent 70%)', pointerEvents: 'none', zIndex: 0 }} />
      <header className="ss-public-header" style={{ position: 'relative', zIndex: 1, padding: '24px 48px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-hairline)' }}>
        <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, color: 'var(--text-primary)', textDecoration: 'none' }}>
          <span style={{ display: 'inline-flex' }}>
            <ArthLogo variant="full" height={26} />
          </span>
          <span style={{ color: 'var(--text-primary)', fontSize: 18, fontWeight: 600, letterSpacing: '-0.02em' }}>Ledger</span>
        </Link>
        <nav style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <ThemeToggleButton />
          <Link
            to="/login"
            style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', padding: '8px 16px', fontSize: 14, fontWeight: 500, textDecoration: 'none' }}
          >
            Log In
          </Link>
          <Link to="/login?mode=signup" style={{ padding: '8px 18px', border: '1px solid var(--border-hairline)', borderRadius: 8, color: 'var(--text-primary)', background: 'transparent', fontSize: 14, fontWeight: 500, textDecoration: 'none', textAlign: 'center' }}>Sign Up</Link>
        </nav>
      </header>

      <div className="ss-public-content" style={{ position: 'relative', zIndex: 1, flex: 1, minWidth: 0 }}>
      <main className="ss-public-main" style={{ maxWidth: 1280, padding: '0 48px', margin: '0 auto' }}>
        <section className="ss-public-hero" style={{
          display: 'grid',
          gridTemplateColumns: '1.3fr 1fr',
          gap: 80,
          padding: '48px 0 64px',
          alignItems: 'center',
          minHeight: 'calc(100vh - 120px)',
        }}>
          <div>
            <div style={{ ...kickerStyle, marginBottom: 32 }}>PERSONAL FINANCE — LEDGER</div>
            <h1 style={{ fontFamily: headingFont, fontSize: 'clamp(36px, 4.5vw, 60px)', fontWeight: 400, letterSpacing: '-0.03em', lineHeight: 1.1, color: 'var(--text-primary)', margin: 0 }}>
              Clarity and precision<br />for your Indian<br />personal finances.
            </h1>
            <p style={{ marginTop: 32, maxWidth: 480, fontSize: 15, lineHeight: 1.7, ...mutedText }}>
              Track income and expenses in exact integer paise, segregate Cash and Online/UPI balances, manage People &amp; Debt obligations, import bank statements, and organize Tax &amp; Financial Documents — all backed by your local MongoDB.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 32, alignItems: 'center' }}>
              <Link to="/login?mode=signup" style={{ padding: '14px 28px', background: 'var(--action-primary-bg)', color: 'var(--action-primary-fg)', borderRadius: 8, fontWeight: 500, fontSize: 14, textDecoration: 'none' }}>
                Get started
              </Link>
              <Link
                to="/login"
                style={{ background: 'transparent', border: '1px solid var(--border-hairline)', color: 'var(--text-primary)', padding: '14px 28px', borderRadius: 8, fontSize: 14, fontWeight: 500, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box', transition: 'border-color 0.2s ease' }}
                onMouseEnter={(event) => { event.currentTarget.style.borderColor = 'var(--border-strong)'; }}
                onMouseLeave={(event) => { event.currentTarget.style.borderColor = 'var(--border-hairline)'; }}
              >
                Log in
              </Link>
            </div>
            <div style={{ ...kickerStyle, marginTop: 28 }}>LOG / TRACK / UNDERSTAND</div>
          </div>

          <div className="ss-public-hero-art" style={{ position: 'relative', height: 480, perspective: 1200 }}>
            <div aria-hidden="true" style={{
              position: 'absolute', top: 0, right: 0, width: 300, height: 360,
              background: 'linear-gradient(135deg, #e5e7eb 0%, #52525b 100%)',
              border: '1px solid #52525b', borderRadius: 20, overflow: 'hidden', isolation: 'isolate',
              transform: 'rotate(8deg) translateZ(0)', willChange: 'transform',
              opacity: 0.85, zIndex: 1, filter: 'blur(0.5px)',
            }}>
              <img
                src="https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=600&q=70&sat=-100"
                alt=""
                style={{
                  position: 'absolute',
                  inset: 0,
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  borderRadius: 'inherit',
                  opacity: 0.85,
                  mixBlendMode: 'luminosity',
                  pointerEvents: 'none',
                }}
              />
              <div style={{ position: 'absolute', inset: 0, borderRadius: 'inherit', background: 'linear-gradient(115deg, transparent 0%, rgba(255,255,255,0.25) 45%, transparent 60%)', backgroundSize: '300% 300%', animation: 'sheen 8s ease-in-out infinite' }} />
              <div style={{ position: 'absolute', inset: 24, borderRadius: 'inherit', background: 'repeating-linear-gradient(to bottom, transparent 0px, transparent 11px, rgba(255,255,255,0.06) 12px, transparent 13px)' }} />
            </div>
            <div aria-hidden="true" style={{
              position: 'absolute', top: 80, right: 0, width: 280, height: 340,
              background: 'linear-gradient(135deg, #52525b 0%, var(--border-hairline) 100%)',
              border: '1px solid var(--border-strong)', borderRadius: 20, overflow: 'hidden', isolation: 'isolate',
              transform: 'rotate(16deg) translateZ(0)', willChange: 'transform',
              opacity: 0.6, zIndex: 0, filter: 'blur(1px)',
            }}>
              <img
                src="https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&w=600&q=70&sat=-100"
                alt=""
                style={{
                  position: 'absolute',
                  inset: 0,
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  borderRadius: 'inherit',
                  opacity: 0.85,
                  mixBlendMode: 'luminosity',
                  pointerEvents: 'none',
                }}
              />
              <div style={{ position: 'absolute', inset: 0, borderRadius: 'inherit', background: 'radial-gradient(circle at 30% 40%, rgba(255,255,255,0.15) 0%, transparent 50%)', animation: 'pulse 6s ease-in-out infinite' }} />
            </div>
            <div style={{
              position: 'absolute', top: 40, left: 40, width: 320, boxSizing: 'border-box',
              background: 'linear-gradient(180deg, var(--border-hairline) 0%, var(--bg-surface) 100%)',
              border: '1px solid var(--border-hairline)', borderRadius: 20, overflow: 'hidden', isolation: 'isolate',
              transform: 'rotate(-6deg) translateZ(0)', willChange: 'transform',
              boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.05), 0 24px 48px -12px rgba(0,0,0,0.5)', zIndex: 2, padding: 22,
              display: 'flex', flexDirection: 'column', gap: 18,
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-hairline)', paddingBottom: 12 }}>
                <span style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-secondary)', fontWeight: 600 }}>
                  Ledger Minimal · Live Architecture
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '4px 10px', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 999, fontSize: 10, fontWeight: 500, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-secondary)', backdropFilter: 'blur(8px)' }}>
                  <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#4ade80', boxShadow: '0 0 8px rgba(74,222,128,0.6)', display: 'inline-block', animation: 'statusPulse 2s ease-in-out infinite' }} />
                  Local MongoDB
                </span>
              </div>

              <div style={{ position: 'relative', display: 'flex', justifyContent: 'flex-start', alignItems: 'flex-start', width: '100%', boxSizing: 'border-box', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.04)', borderRadius: 12, padding: '20px 24px', overflow: 'visible' }}>
                <div aria-hidden="true" style={{ position: 'absolute', inset: 0, background: 'radial-gradient(circle at 20% 50%, rgba(255,255,255,0.04) 0%, transparent 60%)', pointerEvents: 'none', zIndex: 0 }} />
                <div style={{ position: 'relative', zIndex: 1 }}>
                  <div style={{ fontSize: 10, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--text-secondary)', marginBottom: 6 }}>Total Available Balance</div>
                  <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 'clamp(24px, 4.5vw, 28px)', fontWeight: 700, marginTop: 8, textShadow: '0 2px 10px rgba(0,0,0,0.5)', whiteSpace: 'nowrap', overflow: 'visible' }}>₹1,48,250.00</div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, borderTop: '1px solid var(--border-hairline)', paddingTop: 20, marginTop: 20 }}>
                <div>
                  <div style={{ fontSize: 10, fontWeight: 500, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--text-muted)', opacity: 0.8, marginBottom: 4 }}>Cash Balance</div>
                  <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', marginTop: 2 }}>₹12,400.00</div>
                </div>
                <div>
                  <div style={{ fontSize: 10, fontWeight: 500, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--text-muted)', opacity: 0.8, marginBottom: 4 }}>Online &amp; UPI</div>
                  <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', marginTop: 2 }}>₹1,35,850.00</div>
                </div>
              </div>

              <div style={{ borderTop: '1px solid var(--border-hairline)', paddingTop: 16, marginTop: 16, paddingBottom: 24, marginBottom: 0 }}>
                <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 12, color: 'var(--text-muted)' }}>Spending by Necessity</div>
                <div style={{ display: 'flex', height: 6, border: '1px solid var(--border-hairline)', borderRadius: 999, overflow: 'hidden', background: 'var(--bg-surface)', marginBottom: 10 }}>
                  <div style={{ width: '62%', background: '#a1a1aa' }} />
                  <div style={{ width: '26%', background: '#71717a' }} />
                  <div style={{ width: '12%', background: 'var(--border-strong)' }} />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--text-muted)', letterSpacing: '0.05em' }}>
                  <span>Essential 62%</span>
                  <span>Optional 26%</span>
                  <span>Luxury 12%</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section style={{ padding: '56px 0' }}>
          <div style={{ ...kickerStyle, textAlign: 'center', marginBottom: 16 }}>WHAT YOU GET</div>
          <h2 style={{ textAlign: 'center', fontFamily: headingFont, fontSize: 40, fontWeight: 300, letterSpacing: '-0.03em', color: 'var(--text-primary)', margin: '0 0 64px' }}>Built for clarity</h2>
          <div className="ss-public-features" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1, background: 'var(--border-hairline)', border: '1px solid var(--border-hairline)', borderRadius: 16, overflow: 'hidden' }}>
            {features.map((feature) => (
              <div key={feature.title} style={{ background: 'var(--bg-canvas)', padding: 40 }}>
                <div style={{ fontFamily: headingFont, fontSize: 18, fontWeight: 500, letterSpacing: '-0.03em', color: 'var(--text-primary)', marginBottom: 12 }}>
                  <span style={{ filter: 'grayscale(1)' }}>                  <UiIcon name={feature.icon} size={18} /></span> {feature.title}
                </div>
                <div style={{ fontFamily: pageFont, fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.7 }}>{feature.desc}</div>
              </div>
            ))}
          </div>
        </section>

        <section className="ss-public-padded" style={{ padding: '56px 48px', maxWidth: 1280, margin: '0 auto' }}>
          <div className="ss-public-steps" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gridTemplateRows: 'auto auto', gap: 16 }}>
            <div style={{ gridColumn: 'span 2', gridRow: 'span 2', background: 'linear-gradient(160deg, var(--bg-surface) 0%, var(--bg-canvas) 100%)', border: '1px solid var(--border-hairline)', borderRadius: 24, padding: 40, position: 'relative', overflow: 'hidden', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', minHeight: 420 }}>
              <div style={{ position: 'absolute', top: -80, right: -80, width: 320, height: 320, pointerEvents: 'none' }}>
                <div style={{ position: 'absolute', inset: 0, border: '1px solid var(--border-hairline)', borderRadius: '50%' }} />
                <div style={{ position: 'absolute', inset: 40, border: '1px solid var(--border-hairline)', borderRadius: '50%' }} />
                <div style={{ position: 'absolute', inset: 80, border: '1px solid var(--border-hairline)', borderRadius: '50%' }} />
              </div>
              <div style={{ position: 'relative', zIndex: 1 }}>
                <div style={{ fontSize: 11, letterSpacing: '0.15em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 24 }}>01 — LOG</div>
                <h3 style={{ fontFamily: headingFont, fontSize: 32, fontWeight: 300, letterSpacing: '-0.02em', color: 'var(--text-primary)', lineHeight: 1.2, marginBottom: 16 }}>Log expenses<br />in seconds.</h3>
                <p style={{ fontFamily: pageFont, fontSize: 15, color: 'var(--text-secondary)', lineHeight: 1.6, maxWidth: 340 }}>Quick-add any transaction with categories and notes. No spreadsheets.</p>
              </div>
              <div style={{ fontSize: 120, fontWeight: 200, letterSpacing: '-0.05em', color: 'var(--border-hairline)', lineHeight: 1, position: 'absolute', bottom: 24, right: 32, pointerEvents: 'none' }}>01</div>
            </div>

            <div style={{ gridColumn: 'span 2', gridRow: 'span 1', background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)', borderRadius: 20, padding: 32, position: 'relative', overflow: 'hidden', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', minHeight: 200 }}>
              <div style={{ position: 'absolute', top: 24, right: 24, width: 60, height: 60, border: '1px solid var(--border-hairline)', borderRadius: '50%', pointerEvents: 'none' }} />
              <div style={{ position: 'relative', zIndex: 1 }}>
                <div style={{ fontSize: 11, letterSpacing: '0.15em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 12 }}>02 — TRACK</div>
                <h3 style={{ fontFamily: headingFont, fontSize: 22, fontWeight: 400, letterSpacing: '-0.02em', color: 'var(--text-primary)', lineHeight: 1.3, marginBottom: 8 }}>Track balance in real time.</h3>
                <p style={{ fontFamily: pageFont, fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6, maxWidth: 380 }}>Cash and online balances stay synced across every account.</p>
              </div>
            </div>

            <div style={{ gridColumn: 'span 1', gridRow: 'span 1', background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)', borderRadius: 20, padding: 28, position: 'relative', overflow: 'hidden', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', minHeight: 200 }}>
              <div style={{ display: 'flex', gap: 6, position: 'absolute', top: 20, right: 20, pointerEvents: 'none' }}>
                <div style={{ width: 6, height: 6, background: 'var(--border-hairline)', borderRadius: '50%' }} />
                <div style={{ width: 6, height: 6, background: 'var(--border-hairline)', borderRadius: '50%' }} />
                <div style={{ width: 6, height: 6, background: 'var(--border-hairline)', borderRadius: '50%' }} />
              </div>
              <div style={{ position: 'relative', zIndex: 1 }}>
                <div style={{ fontSize: 11, letterSpacing: '0.15em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 12 }}>03 — ANALYZE</div>
                <h3 style={{ fontFamily: headingFont, fontSize: 18, fontWeight: 500, letterSpacing: '-0.01em', color: 'var(--text-primary)', lineHeight: 1.3 }}>Understand your spending.</h3>
              </div>
            </div>

            <div style={{ gridColumn: 'span 1', gridRow: 'span 1', background: 'radial-gradient(circle at 50% 50%, var(--border-hairline) 0%, var(--bg-canvas) 70%)', border: '1px solid var(--border-hairline)', borderRadius: 20, padding: 28, position: 'relative', overflow: 'hidden', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', minHeight: 200 }}>
              <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--action-primary-bg)', boxShadow: '0 0 24px rgba(255,255,255,0.4)', marginBottom: 16 }} />
              <div style={{ fontSize: 12, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--text-secondary)', textAlign: 'center', lineHeight: 1.5 }}>PRIVATE<br />BY DEFAULT</div>
            </div>
          </div>
        </section>

        <section className="ss-public-padded" style={{ padding: '56px 48px', maxWidth: 1280, margin: '0 auto' }}>
          <div className="ss-public-philosophy" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 64, alignItems: 'center' }}>
            <div className="ss-public-stats" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 32 }}>
              {stats.map(([value, label], index) => (
                <div key={index}>
                  <div style={{ fontFamily: headingFont, fontSize: 48, fontWeight: 200, letterSpacing: '-0.04em', color: 'var(--text-primary)', lineHeight: 1, marginBottom: 8 }}>{value}</div>
                  <div style={{ height: 1, width: 20, background: 'var(--border-hairline)', marginBottom: 10 }} />
                  <div style={{ ...kickerStyle }}>{label}</div>
                </div>
              ))}
            </div>
            <div>
              <div style={{ ...kickerStyle, marginBottom: 24 }}>OUR PHILOSOPHY</div>
              <h2 style={{ fontFamily: headingFont, fontSize: 36, fontWeight: 300, letterSpacing: '-0.02em', color: 'var(--text-primary)', lineHeight: 1.2, marginBottom: 20 }}>Money should be understood, not just tracked.</h2>
              <p style={{ fontFamily: pageFont, fontSize: 15, color: 'var(--text-secondary)', lineHeight: 1.7 }}>Every transaction tells a story. SpendSense turns scattered expenses into a clear ledger of where your money goes — and why it matters.</p>
            </div>
          </div>
        </section>

        <section style={{ padding: '56px 0', background: 'var(--bg-canvas)', position: 'relative', overflow: 'hidden' }}>
          <div aria-hidden="true" style={{ position: 'absolute', inset: 0, backgroundImage: 'linear-gradient(var(--border-hairline) 1px, transparent 1px), linear-gradient(90deg, var(--border-hairline) 1px, transparent 1px)', backgroundSize: '60px 60px', opacity: 0.3, maskImage: 'radial-gradient(ellipse at center, black 30%, transparent 70%)', WebkitMaskImage: 'radial-gradient(ellipse at center, black 30%, transparent 70%)', pointerEvents: 'none', zIndex: 0 }} />
          <div style={{ position: 'relative', zIndex: 1, textAlign: 'center' }}>
            <div style={{ ...kickerStyle, marginBottom: 24 }}>BUILT FOR CLARITY</div>
            <h2 style={{ fontFamily: headingFont, fontSize: 'clamp(36px, 5vw, 56px)', fontWeight: 300, letterSpacing: '-0.03em', color: 'var(--text-primary)', lineHeight: 1.1, maxWidth: 800, margin: '0 auto', textAlign: 'center' }}>
              <span style={{ display: 'block' }}>Every transaction.</span>
              <span style={{ display: 'block', color: 'var(--text-secondary)' }}>Every pattern.</span>
              <span style={{ display: 'block', color: 'var(--text-muted)', fontStyle: 'italic', fontWeight: 200 }}>Every insight.</span>
            </h2>
          </div>
        </section>

        <section className="ss-public-padded" style={{ padding: '56px 48px', maxWidth: 1280, margin: '0 auto' }}>
          <div className="ss-public-cta-card" style={{ position: 'relative', background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)', borderRadius: 28, padding: '88px 48px', textAlign: 'center', overflow: 'hidden' }}>
            <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', width: 500, height: 500, border: '1px solid var(--border-hairline)', borderRadius: '50%', pointerEvents: 'none' }} />
            <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', width: 700, height: 700, border: '1px solid var(--border-hairline)', borderRadius: '50%', pointerEvents: 'none' }} />
            <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', width: 900, height: 900, border: '1px solid var(--border-hairline)', borderRadius: '50%', pointerEvents: 'none' }} />
            <div style={{ position: 'relative', zIndex: 1 }}>
              <div style={{ ...kickerStyle, marginBottom: 24 }}>READY TO START</div>
              <h2 style={{ fontFamily: headingFont, fontSize: 'clamp(32px, 4vw, 48px)', fontWeight: 300, letterSpacing: '-0.02em', color: 'var(--text-primary)', marginBottom: 16 }}>Start tracking today</h2>
              <p style={{ fontFamily: pageFont, fontSize: 15, color: 'var(--text-secondary)', marginBottom: 40 }}>Free to use. No credit card required.</p>
              <Link to="/login?mode=signup" style={{ display: 'inline-block', padding: '16px 40px', background: 'var(--action-primary-bg)', color: 'var(--action-primary-fg)', borderRadius: 8, fontWeight: 500, fontSize: 15, textDecoration: 'none' }}>Create free account</Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="ss-public-footer" style={{ borderTop: '1px solid var(--border-hairline)', padding: '48px 48px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12, color: 'var(--text-muted)' }}>
        <span>SpendSense · Ledger Minimal · Confidential &amp; Sovereign</span>
      </footer>
      </div>
    </div>
  );
}
