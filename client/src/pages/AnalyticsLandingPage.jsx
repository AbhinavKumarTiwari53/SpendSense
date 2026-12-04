import React from 'react';
import { Badge } from '../components/Badge';
import { UiIcon } from '../components/UiIcon';

export default function AnalyticsLandingPage({ onNavigate }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 28, paddingBottom: 48, maxWidth: 960, margin: '0 auto', width: '100%' }}>
      {/* Page Header */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
          <h1 style={{ fontSize: 26, fontWeight: 700, letterSpacing: '-0.02em', margin: 0 }}>
            Analytics
          </h1>
          <Badge variant="essential" dot>Intelligence Suite</Badge>
        </div>
        <p style={{ fontSize: 14, color: 'var(--text-secondary)', margin: 0, lineHeight: 1.5 }}>
          Understand your spending patterns and discover unusual financial activity.
        </p>
      </div>

      {/* Two Attractive Feature Cards */}
      <div className="ss-grid-2" style={{ gap: 20 }}>
        {/* CARD 1: Spending Behaviour Analysis */}
        <div
          className="ss-card"
          style={{
            padding: '28px 24px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            borderRadius: 12,
            border: '1px solid var(--border-hairline)',
            background: 'var(--bg-surface)',
            boxShadow: 'var(--shadow-xs)',
            transition: 'all 0.2s ease',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
              <div
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 10,
                  background: 'var(--bg-surface-subtle)',
                  border: '1px solid var(--border-hairline)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--text-secondary)',
                }}
              >
                <UiIcon name="chartBar" size={24} />
              </div>
              <Badge variant="essential" size="xs">Feature 3</Badge>
            </div>

            <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8, letterSpacing: '-0.01em' }}>
              Spending Behaviour Analysis
            </h2>

            <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: 20 }}>
              Understand when, where, and how you spend your money through detailed spending pattern analysis.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 24, fontSize: 12, color: 'var(--text-muted)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ color: 'var(--income-dot)' }}>✓</span>
                <span>Weekday vs. Weekend spending density &amp; ratios</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ color: 'var(--income-dot)' }}>✓</span>
                <span>Calendar heatmap with zero-spend day tracking</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ color: 'var(--income-dot)' }}>✓</span>
                <span>Time-of-day circadian analysis (Morning to Night)</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ color: 'var(--income-dot)' }}>✓</span>
                <span>Average Transaction Value (ATV) &amp; ticket size drift</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            className="ss-btn ss-btn-primary"
            style={{ width: '100%', justifyContent: 'center', padding: '10px 16px', fontSize: 13 }}
            onClick={() => onNavigate('spending-behaviour')}
          >
            View Analysis →
          </button>
        </div>

        {/* CARD 2: Anomaly Detection */}
        <div
          className="ss-card"
          style={{
            padding: '28px 24px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            borderRadius: 12,
            border: '1px solid var(--border-hairline)',
            background: 'var(--bg-surface)',
            boxShadow: 'var(--shadow-xs)',
            transition: 'all 0.2s ease',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
              <div
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 10,
                  background: 'var(--bg-surface-subtle)',
                  border: '1px solid var(--border-hairline)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--text-secondary)',
                }}
              >
                <UiIcon name="shield" size={24} />
              </div>
              <Badge variant="warning" size="xs">New Feature</Badge>
            </div>

            <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8, letterSpacing: '-0.01em' }}>
              Anomaly Detection
            </h2>

            <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: 20 }}>
              Identify unusual transactions and abnormal spending patterns using statistical analysis.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 24, fontSize: 12, color: 'var(--text-muted)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ color: '#ea580c' }}>✓</span>
                <span>Statistical Z-Score outlier detection (≥1.5σ)</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ color: '#ea580c' }}>✓</span>
                <span>IQR non-parametric upper fence detection</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ color: '#ea580c' }}>✓</span>
                <span>Category-normalized deviation flags</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ color: '#ea580c' }}>✓</span>
                <span>Daily spending spike detection &amp; review status workflow</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            className="ss-btn ss-btn-primary"
            style={{ width: '100%', justifyContent: 'center', padding: '10px 16px', fontSize: 13 }}
            onClick={() => onNavigate('anomaly-detection')}
          >
            View Anomalies →
          </button>
        </div>
      </div>
    </div>
  );
}
