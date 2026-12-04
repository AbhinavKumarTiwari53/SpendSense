import React, { useState, useRef, useEffect } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ArthLogo } from './components/ArthLogo';
import { QuickAddModal } from './components/QuickAddModal';
import { StatementImportModal } from './components/StatementImportModal';
import { UiIcon } from './components/UiIcon';
import UnauthenticatedHome from './pages/UnauthenticatedHome';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import LedgerPage from './pages/LedgerPage';
import PeoplePage from './pages/PeoplePage';
import CategoriesPage from './pages/CategoriesPage';
import DocumentsTaxPage from './pages/DocumentsTaxPage';
import PlanningPage from './pages/PlanningPage';
import SettingsPage from './pages/SettingsPage';
import SpendingBehaviourPage from './pages/SpendingBehaviourPage';
import AnalyticsLandingPage from './pages/AnalyticsLandingPage';
import AnomalyDetectionPage from './pages/AnomalyDetectionPage';

const PLANNING_VIEWS = [
  { id: 'safe-to-spend', icon: 'shield', label: 'Safe to Spend' },
  { id: 'emi-planner', icon: 'chartBar', label: 'EMI Stress Test' },
  { id: 'goal-planner', icon: 'target', label: 'Goal Planner' },
  { id: 'fire-planning', icon: 'flame', label: 'FIRE Planning' },
  { id: 'insights', icon: 'activity', label: 'Spending Behaviour' },
];

function AppShell() {
  const { user, loading, logout } = useAuth();
  const [activeView, setActiveView] = useState(() => {
    const hash = window.location.hash.replace(/^#\/?/, '');
    const validViews = [
      'home', 'ledger', 'analytics', 'spending-behaviour', 'anomaly-detection',
      'people', 'documents', 'settings', 'categories',
      'safe-to-spend', 'emi-planner', 'goal-planner', 'fire-planning', 'insights'
    ];
    return validViews.includes(hash) ? hash : 'home';
  });
  const [isPlanningOpen, setIsPlanningOpen] = useState(false);
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [ledgerFilter, setLedgerFilter] = useState(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [toast, setToast] = useState('');
  const planningRef = useRef(null);

  useEffect(() => {
    window.location.hash = activeView === 'home' ? '' : `#/${activeView}`;
  }, [activeView]);

  useEffect(() => {
    const onHashChange = () => {
      const hash = window.location.hash.replace(/^#\/?/, '');
      if (hash && hash !== activeView) {
        setActiveView(hash);
      } else if (!hash && activeView !== 'home') {
        setActiveView('home');
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [activeView]);

  useEffect(() => {
    const handler = (e) => {
      if (planningRef.current && !planningRef.current.contains(e.target)) {
        setIsPlanningOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, background: 'var(--bg-canvas)', color: 'var(--text-primary)' }}>
        <ArthLogo variant="full" height={28} />
        <div className="ss-spinner" />
      </div>
    );
  }

  if (!user) {
    return <UnauthenticatedHome />;
  }

  const isPlanningActive = PLANNING_VIEWS.some((p) => p.id === activeView && p.id !== 'insights');

  return (
    <div
      className="ss-app-shell"
      style={{
        minHeight: '100vh',
        display: 'flex',
        background: 'var(--bg-canvas)',
        color: 'var(--text-primary)',
        fontFamily: 'Inter, sans-serif',
      }}
    >
      <style>{`
        .ss-sidebar {
          position: sticky;
          top: 0;
          z-index: 50;
          width: 260px;
          flex-shrink: 0;
          height: 100vh;
          overflow-y: auto;
          background: var(--bg-canvas);
          border-right: 1px solid var(--border-hairline);
          padding: 24px 16px;
          display: flex;
          flex-direction: column;
          font-family: Inter, sans-serif;
        }
        .ss-sidebar-content {
          display: flex !important;
          flex-direction: column;
          min-height: 100%;
        }
        .ss-sidebar-checkbox,
        .ss-sidebar-toggle { display: none; }
        .ss-brand {
          gap: 12px;
          margin: 0 0 40px 8px;
          align-self: flex-start;
        }
        .ss-brand-tag {
          font-size: 18px;
          font-weight: 600;
          letter-spacing: -0.02em;
          text-transform: none;
          color: var(--text-primary);
          background: transparent;
          border: 0;
          padding: 0;
        }
        .ss-sidebar .ss-mobile-shortcuts { display: none; }
        .ss-nav-pills {
          display: flex;
          flex: 1;
          flex-direction: column;
          align-items: stretch;
          gap: 4px;
          background: transparent;
          padding: 0;
          border: 0;
          margin: 0;
        }
        .ss-nav-pill {
          width: 100%;
          display: flex;
          align-items: center;
          justify-content: flex-start;
          gap: 12px;
          padding: 10px 12px;
          font-size: 14px;
          font-weight: 500;
          color: var(--text-secondary);
          text-align: left;
          text-decoration: none;
          border-radius: 8px;
          transition: color 0.2s ease, background 0.2s ease;
        }
        .ss-nav-pill:hover {
          color: var(--text-primary);
          background: var(--bg-surface-subtle);
        }
        .ss-nav-pill.active {
          color: var(--text-primary);
          background: var(--bg-surface-subtle);
          box-shadow: none;
        }
        .dark .ss-nav-pill:hover,
        [data-theme="dark"] .ss-nav-pill:hover,
        .dark .ss-dropdown-item:hover,
        [data-theme="dark"] .ss-dropdown-item:hover {
          background: rgba(255, 255, 255, 0.05);
        }
        .dark .ss-nav-pill.active,
        [data-theme="dark"] .ss-nav-pill.active,
        .dark .ss-dropdown-item.active,
        [data-theme="dark"] .ss-dropdown-item.active {
          background: linear-gradient(180deg, #2a2a2d 0%, #222225 100%);
          color: #ffffff;
          box-shadow: 0 1px 2px rgba(0, 0, 0, 0.5);
        }
        .ss-sidebar .ss-dropdown { width: 100%; }
        .ss-dropdown-menu {
          width: 100%;
          background: var(--bg-canvas);
          border-color: var(--border-hairline);
        }
        .ss-dropdown-item { color: var(--text-secondary); }
        .ss-dropdown-item { display: flex; align-items: center; gap: 12px; }
        .ss-dropdown-item:hover,
        .ss-dropdown-item.active {
          color: var(--text-primary);
          background: var(--bg-surface-subtle);
        }
        .ss-sidebar-account {
          margin-top: auto;
          border-top: 1px solid var(--border-hairline);
          padding-top: 16px;
        }
        .ss-sidebar-account .ss-header-user-controls {
          display: flex;
          flex-direction: column;
          align-items: stretch;
          gap: 12px !important;
        }
        .ss-sidebar-account .ss-header-username {
          max-width: 100% !important;
        }
        .ss-header-signout {
          width: 100%;
          background: transparent !important;
          border: 1px solid var(--border-hairline) !important;
          color: var(--text-primary) !important;
          padding: 8px 16px !important;
          border-radius: 8px !important;
          font-size: 14px !important;
          font-weight: 500 !important;
          transition: border-color 0.2s ease !important;
        }
        .ss-header-signout:hover { border-color: var(--border-strong) !important; }
        .ss-app-content { flex: 1; min-width: 0; }
        .ss-card {
          background: var(--bg-surface) !important;
          border: 1px solid var(--border-hairline) !important;
          border-radius: 12px !important;
          padding: 24px !important;
          color: var(--text-primary);
          box-shadow: none !important;
        }
        .ss-app-content h1,
        .ss-app-content h2 {
          font-size: 28px !important;
          font-weight: 500 !important;
          letter-spacing: -0.02em !important;
          color: var(--text-primary) !important;
        }
        .ss-app-content .ss-label {
          color: var(--text-muted) !important;
          font-size: 12px;
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }
        .ss-btn-primary {
          background: var(--action-primary-bg);
          color: var(--action-primary-fg);
          border: 0;
          border-radius: 8px;
          padding: 10px 16px;
          font-weight: 500;
          box-shadow: none;
        }
        .ss-btn-secondary {
          background: transparent;
          border: 1px solid var(--border-hairline);
          color: var(--text-primary);
          border-radius: 8px;
          padding: 10px 16px;
        }
        .ss-input, input, select, textarea {
          background: var(--bg-canvas);
          border: 1px solid var(--border-hairline);
          border-radius: 8px;
          color: var(--text-primary);
        }
        .ss-input:focus, input:focus, select:focus, textarea:focus {
          border-color: var(--border-strong) !important;
        }
        @media (max-width: 767px) {
          .ss-sidebar {
            position: fixed !important;
            top: 12px !important;
            left: 12px !important;
            width: auto !important;
            height: auto !important;
            overflow: visible !important;
            padding: 0 !important;
            background: transparent !important;
            border: 0 !important;
          }
          .ss-sidebar-checkbox {
            position: fixed;
            top: 12px;
            left: 12px;
            z-index: 102;
            display: block;
            width: 44px;
            height: 44px;
            margin: 0;
            opacity: 0;
            cursor: pointer;
          }
          .ss-sidebar-toggle {
            position: fixed;
            top: 12px;
            left: 12px;
            z-index: 101;
            display: flex;
            align-items: center;
            justify-content: center;
            width: 44px;
            height: 44px;
            border: 1px solid var(--border-hairline);
            border-radius: 8px;
            background: var(--bg-surface);
            color: var(--text-primary);
            cursor: pointer;
            font-size: 20px;
          }
          .ss-sidebar-content { display: none !important; }
          .ss-sidebar-checkbox:checked ~ .ss-sidebar-content {
            position: fixed;
            inset: 0 auto 0 0;
            z-index: 100;
            width: min(260px, 85vw);
            height: 100vh;
            min-height: 100vh;
            overflow-y: auto;
            display: flex !important;
            padding: 68px 16px 24px;
            background: var(--bg-surface);
            border-right: 1px solid var(--border-hairline);
            box-shadow: 12px 0 32px rgba(0, 0, 0, 0.45);
          }
          .ss-sidebar-checkbox:checked ~ .ss-sidebar-content .ss-mobile-shortcuts {
            display: flex;
            align-self: flex-start;
            margin: -24px 0 24px 8px;
          }
          .ss-app-content {
            padding: 72px 16px 88px !important;
          }
          .ss-dashboard-page { min-height: auto !important; padding: 0 !important; }
          .ss-grid-2,
          .ss-grid-3,
          .ss-grid-dashboard {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
      <aside className="ss-sidebar">
        <input
          id="ss-sidebar-checkbox"
          className="ss-sidebar-checkbox"
          type="checkbox"
          aria-label="Toggle navigation"
        />
        <label className="ss-sidebar-toggle" htmlFor="ss-sidebar-checkbox" aria-label="Open navigation">
          <UiIcon name="menu" size={20} />
        </label>
        <div className="ss-sidebar-content">
          <button
            type="button"
            onClick={() => setActiveView('home')}
            className="ss-brand"
            style={{ background: 'none', border: 'none', color: 'inherit' }}
          >
            <ArthLogo variant="full" height={26} />
            <span className="ss-brand-tag">Ledger</span>
          </button>

          <div className="ss-mobile-shortcuts">
            <button
              type="button"
              className={`ss-mobile-shortcut-btn ${activeView === 'documents' ? 'active' : ''}`}
              onClick={() => setActiveView('documents')}
            >
              Docs
            </button>
            <button
              type="button"
              className={`ss-mobile-shortcut-btn ${isPlanningActive ? 'active' : ''}`}
              onClick={() => setActiveView('safe-to-spend')}
            >
              Plan
            </button>
          </div>

          <nav className="ss-nav-pills" aria-label="Primary Navigation">
              <button
                type="button"
                onClick={() => setActiveView('home')}
                className={`ss-nav-pill ${activeView === 'home' ? 'active' : ''}`}
              >
                <UiIcon name="home" />
                Dashboard
              </button>
              <button
                type="button"
                onClick={() => { setLedgerFilter(null); setActiveView('ledger'); }}
                className={`ss-nav-pill ${activeView === 'ledger' ? 'active' : ''}`}
              >
                <UiIcon name="book" />
                Ledger
              </button>
              <button
                type="button"
                onClick={() => setActiveView('analytics')}
                className={`ss-nav-pill ${activeView === 'analytics' || activeView === 'spending-behaviour' || activeView === 'anomaly-detection' || activeView === 'insights' ? 'active' : ''}`}
              >
                <UiIcon name="chartLine" />
                Analytics
              </button>
              <button
                type="button"
                onClick={() => setActiveView('documents')}
                className={`ss-nav-pill ${activeView === 'documents' ? 'active' : ''}`}
              >
                <UiIcon name="fileText" />
                Documents &amp; Tax
              </button>

              {/* Planning Dropdown */}
              <div className="ss-dropdown" ref={planningRef}>
                <button
                  type="button"
                  onClick={() => setIsPlanningOpen((p) => !p)}
                  className={`ss-nav-pill ${isPlanningActive ? 'active' : ''}`}
                >
                  <UiIcon name="target" />
                  <span>Planning</span>
                  <UiIcon name="chevronDown" size={14} style={{ marginLeft: 'auto', opacity: 0.6 }} />
                </button>
                {isPlanningOpen && (
                  <div className="ss-dropdown-menu">
                    {PLANNING_VIEWS.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => { setActiveView(item.id); setIsPlanningOpen(false); }}
                        className={`ss-dropdown-item ${activeView === item.id ? 'active' : ''}`}
                      >
                        <UiIcon name={item.icon} />
                        <span>{item.label}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => setActiveView('people')}
                className={`ss-nav-pill ${activeView === 'people' ? 'active' : ''}`}
              >
                <UiIcon name="users" />
                People
              </button>
              <button
                type="button"
                onClick={() => setActiveView('settings')}
                className={`ss-nav-pill ${activeView === 'settings' || activeView === 'categories' ? 'active' : ''}`}
              >
                <UiIcon name="settings" />
                Settings
              </button>
          </nav>

          {/* Right User & Sign Out */}
          <div className="ss-sidebar-account">
            <div className="ss-header-user-controls" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span className="ss-badge ss-badge-income ss-badge-xs" title="Connected to local MongoDB">
                <span className="ss-badge-dot" style={{ backgroundColor: 'var(--income-dot)' }} />
                MongoDB
              </span>
              <span className="font-mono ss-header-username" style={{ fontSize: 12, color: 'var(--text-secondary)', maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {user.username ? `@${user.username}` : user.displayName || user.email}
              </span>
              <button type="button" onClick={logout} className="ss-btn ss-btn-secondary ss-btn-sm ss-header-signout">
                Sign Out
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <div className="ss-app-content" style={{ padding: '32px 48px' }}>
        {activeView === 'home' && (
          <DashboardPage
            refreshTrigger={refreshTrigger}
            onOpenQuickAdd={() => setIsQuickAddOpen(true)}
            onOpenImport={() => setIsImportOpen(true)}
            onNavigateLedger={(filter) => {
              setLedgerFilter(filter || null);
              setActiveView('ledger');
            }}
            onNavigateAnalytics={() => setActiveView('analytics')}
          />
        )}
        {activeView === 'analytics' && (
          <AnalyticsLandingPage onNavigate={setActiveView} />
        )}
        {(activeView === 'spending-behaviour' || activeView === 'insights') && (
          <SpendingBehaviourPage
            onOpenQuickAdd={() => setIsQuickAddOpen(true)}
            onOpenImport={() => setIsImportOpen(true)}
            onBack={() => setActiveView('analytics')}
          />
        )}
        {activeView === 'anomaly-detection' && (
          <AnomalyDetectionPage onBack={() => setActiveView('analytics')} />
        )}
        {activeView === 'ledger' && (
          <LedgerPage
            initialFilter={ledgerFilter}
            refreshTrigger={refreshTrigger}
            onOpenQuickAdd={() => setIsQuickAddOpen(true)}
            onOpenImport={() => setIsImportOpen(true)}
            onMutated={() => setRefreshTrigger((t) => t + 1)}
          />
        )}
        {activeView === 'people' && <PeoplePage />}
        {activeView === 'categories' && <CategoriesPage onBack={() => setActiveView('settings')} />}
        {activeView === 'documents' && <DocumentsTaxPage />}
        {isPlanningActive && (
          <PlanningPage
            activeModule={activeView}
            onSelectModule={setActiveView}
            onBack={() => setActiveView('home')}
          />
        )}
        {activeView === 'settings' && (
          <SettingsPage
            onOpenCategories={() => setActiveView('categories')}
            onShowToast={showToast}
          />
        )}
        </div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="ss-bottom-nav" aria-label="Mobile Navigation">
        <button type="button" className={`ss-bottom-nav-btn ${activeView === 'home' ? 'active' : ''}`} onClick={() => setActiveView('home')}>
          <UiIcon name="home" />
          <span>Home</span>
        </button>
        <button type="button" className={`ss-bottom-nav-btn ${activeView === 'ledger' ? 'active' : ''}`} onClick={() => setActiveView('ledger')}>
          <UiIcon name="book" />
          <span>Ledger</span>
        </button>
       {/* <button type="button" className="ss-fab-add" onClick={() => setIsQuickAddOpen(true)} aria-label="Quick Add">
          +
        </button> */}
        <button
          type="button"
          className={`ss-bottom-nav-btn ${activeView === 'analytics' || activeView === 'spending-behaviour' || activeView === 'anomaly-detection' || activeView === 'insights' ? 'active' : ''}`}
          onClick={() => setActiveView('analytics')}
        >
          <UiIcon name="chartLine" />
          <span>Analytics</span>
        </button>
        <button type="button" className={`ss-bottom-nav-btn ${activeView === 'people' ? 'active' : ''}`} onClick={() => setActiveView('people')}>
          <UiIcon name="users" />
          <span>People</span>
        </button>
        <button type="button" className={`ss-bottom-nav-btn ${activeView === 'settings' || activeView === 'categories' ? 'active' : ''}`} onClick={() => setActiveView('settings')}>
          <UiIcon name="settings" />
          <span>More</span>
        </button>
      </nav>

      {/* Modals */}
      <QuickAddModal
        isOpen={isQuickAddOpen}
        onClose={() => setIsQuickAddOpen(false)}
        onSuccess={() => {
          setRefreshTrigger((t) => t + 1);
          showToast('Transaction saved successfully.');
        }}
      />
      <StatementImportModal
        isOpen={isImportOpen}
        onClose={() => setIsImportOpen(false)}
        onImported={(count) => {
          setRefreshTrigger((t) => t + 1);
          showToast(`Imported ${count} statement transaction(s) into your ledger.`);
        }}
      />

      {/* Toast */}
      {toast && (
        <div className="ss-toast" role="status">
          <span style={{ color: 'var(--income-dot)', fontWeight: 700 }}>✓</span>
          <span>{toast}</span>
          <button type="button" onClick={() => setToast('')} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', marginLeft: 6 }}>✕</button>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/*" element={<AppShell />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
