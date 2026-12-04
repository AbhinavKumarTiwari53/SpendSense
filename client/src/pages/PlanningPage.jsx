import React from 'react';
import { Badge } from '../components/Badge';
import { UiIcon } from '../components/UiIcon';

const MODULES = {
  'safe-to-spend': {
    icon: 'shield',
    name: 'Safe to Spend',
    phase: 'Phase 2 · Liquidity Engine',
    title: 'Real-Time Discretionary Headroom & Dynamic Daily Allowance',
    description:
      'Calculates exactly how much you can spend today without jeopardizing upcoming rent, EMIs, SIP commitments, or monthly savings targets.',
    capabilities: [
      'Subtracts reserved upcoming bills & recurring commitments from liquid balances',
      'Computes a dynamic daily safe-to-spend allowance that self-adjusts every midnight',
      'Alerts when discretionary burn rate exceeds monthly runway',
    ],
  },
  'emi-planner': {
    icon: 'chartBar',
    name: 'EMI Stress Test',
    phase: 'Phase 2 · Debt Intelligence',
    title: 'Amortization Sensitivity & Prepayment Planner',
    description:
      'Stress-test home, auto, or personal loans against interest rate hikes and simulate how small annual prepayments compress loan tenure.',
    capabilities: [
      'Full principal vs. interest amortization schedule over loan lifetime',
      'What-if simulator for +50bps / +100bps repo rate shocks',
      'Lump-sum & step-up prepayment interest-saved calculator',
    ],
  },
  'goal-planner': {
    icon: 'target',
    name: 'Goal Planner',
    phase: 'Phase 3 · Milestone Tracking',
    title: 'Milestone Accumulation & Inflation-Adjusted Targets',
    description:
      'Map major life goals — emergency fund, down payment, travel, or education — with inflation-adjusted target corpuses and monthly SIP requirements.',
    capabilities: [
      'Separate buckets for short-term liquid goals and long-term equity goals',
      'Automatic inflation adjustment for target year',
      'Progress tracking linked to your monthly net cash flow surplus',
    ],
  },
  'fire-planning': {
    icon: 'flame',
    name: 'FIRE Planning',
    phase: 'Phase 3 · Independence',
    title: 'Safe Withdrawal Rate & Financial Independence Tracker',
    description:
      'Project your Financial Independence number using your real Essential + Optional expense baseline from SpendSense.',
    capabilities: [
      'Derives annual living cost directly from your Necessity-tagged ledger',
      'Models Lean, Regular, and Fat FIRE targets at 3%–4% withdrawal rates',
      'Coast-FIRE age estimation based on current invested corpus',
    ],
  },
  insights: {
    icon: 'activity',
    name: 'Financial Insights',
    phase: 'Phase 2 · Behavioral Analytics',
    title: 'Deterministic Expense Breakdown & Anomaly Detection',
    description:
      'Month-over-month category drift, weekend vs. weekday spend patterns, and recurring subscription detection — computed deterministically on your ledger.',
    capabilities: [
      'Category-by-category MoM variance & lifestyle inflation index',
      'UPI merchant frequency & micro-spend clustering',
      'Zero-AI deterministic rules — 100% reproducible numbers',
    ],
  },
};

export default function PlanningPage({ activeModule = 'safe-to-spend', onSelectModule, onBack }) {
  const mod = MODULES[activeModule] || MODULES['safe-to-spend'];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <div className="ss-pills">
          {Object.entries(MODULES).map(([id, m]) => (
            <button
              key={id}
              type="button"
              className={`ss-pill ${activeModule === id ? 'active' : ''}`}
              onClick={() => onSelectModule(id)}
            >
              <UiIcon name={m.icon} /> {m.name}
            </button>
          ))}
        </div>
        <button type="button" className="ss-btn ss-btn-secondary ss-btn-sm" onClick={onBack}>
          ← Back to Dashboard
        </button>
      </div>

      <section className="ss-card" style={{ padding: '32px 28px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 14 }}>
          <Badge variant="essential" dot><UiIcon name={mod.icon} /> {mod.name}</Badge>
          {activeModule === 'insights' ? (
            <Badge variant="income" dot>Live Feature Available</Badge>
          ) : (
            <Badge variant="warning">{mod.phase} · Coming Soon</Badge>
          )}
        </div>

        <h1 style={{ fontSize: 24, fontWeight: 700, letterSpacing: '-0.02em', marginBottom: 10 }}>
          {mod.title}
        </h1>
        <p style={{ fontSize: 14, color: 'var(--text-secondary)', maxWidth: 680, lineHeight: 1.6, marginBottom: 24 }}>
          {mod.description}
        </p>

        {activeModule === 'insights' && (
          <div style={{ marginBottom: 20 }}>
            <button
              type="button"
              className="ss-btn ss-btn-primary"
              onClick={() => onSelectModule('analytics')}
            >
              Open Live Spending Behaviour Analysis →
            </button>
          </div>
        )}

        <div className="ss-card-subtle" style={{ marginBottom: 20 }}>
          <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-secondary)', marginBottom: 10 }}>
            Planned Capabilities
          </div>
          <ul style={{ paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13, color: 'var(--text-primary)' }}>
            {mod.capabilities.map((cap, idx) => (
              <li key={idx}>{cap}</li>
            ))}
          </ul>
        </div>

        <div className="ss-alert-warning">
          <strong>Ledger Foundation Active:</strong> Keep recording your transactions and tagging Necessity tiers (Essential / Optional / Luxury) — this module will automatically compute from your existing MongoDB history once enabled.
        </div>
      </section>
    </div>
  );
}
