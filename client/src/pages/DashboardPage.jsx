import React, { useState, useEffect, useCallback } from 'react';
import api from '../api/axios';
import {
  formatPaiseToINR,
  formatSignedPaiseToINR,
  formatDateHuman,
  resolveDateRangePreset,
} from '../utils/format';
import { Badge } from '../components/Badge';
import { ConfigureStartingBalancesModal } from '../components/ConfigureStartingBalancesModal';
import { BalanceTransferModal } from '../components/BalanceTransferModal';
import { BalanceAdjustModal } from '../components/BalanceAdjustModal';
import { CategoryIcon, UiIcon } from '../components/UiIcon';

const DATE_PRESETS = [
  { id: 'this_month', label: 'This Month' },
  { id: 'last_month', label: 'Last Month' },
  { id: 'last_30_days', label: 'Last 30 Days' },
  { id: 'this_year', label: 'This Year' },
  { id: 'lifetime', label: 'Lifetime' },
  { id: 'custom', label: 'Custom' },
];

const NECESSITY_COLORS = {
  essential: 'var(--tag-essential-dot)',
  optional: 'var(--tag-optional-dot)',
  luxury: 'var(--tag-luxury-dot)',
};

export default function DashboardPage({ refreshTrigger, onOpenQuickAdd, onOpenImport, onNavigateLedger, onNavigateAnalytics }) {
  const [preset, setPreset] = useState('this_month');
  const [customRange, setCustomRange] = useState(() => resolveDateRangePreset('this_month'));
  const [summary, setSummary] = useState(null);
  const [balances, setBalances] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showAllCats, setShowAllCats] = useState(false);

  const [isConfigOpen, setIsConfigOpen] = useState(false);
  const [isTransferOpen, setIsTransferOpen] = useState(false);
  const [isAdjustOpen, setIsAdjustOpen] = useState(false);

  const activeRange = preset === 'custom' ? customRange : resolveDateRangePreset(preset);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (activeRange.startDate) params.startDate = activeRange.startDate;
      if (activeRange.endDate) params.endDate = activeRange.endDate;

      const [sumRes, balRes] = await Promise.all([
        api.get('/dashboard/summary', { params }),
        api.get('/balances'),
      ]);
      setSummary(sumRes.data);
      setBalances(balRes.data);
    } catch (err) {
      console.error('Dashboard load error:', err);
    } finally {
      setLoading(false);
    }
  }, [activeRange.startDate, activeRange.endDate]);

  useEffect(() => {
    loadData();
  }, [loadData, refreshTrigger]);

  const handlePresetClick = (id) => {
    setPreset(id);
    if (id !== 'custom') {
      setCustomRange(resolveDateRangePreset(id));
    }
  };

  if (loading && !summary) {
    return (
      <div className="ss-dashboard-page" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh', padding: 0, boxSizing: 'border-box', background: 'var(--bg-canvas)', color: 'var(--text-primary)', fontFamily: 'Inter, sans-serif' }}>
        <div className="ss-spinner" style={{ border: '2px solid transparent', borderTop: '2px solid var(--text-primary)' }} />
      </div>
    );
  }

  const isBrandNew = summary && summary.totalActiveTransactionCount === 0;
  const composition = summary?.spendingComposition || [];
  const visibleComposition = showAllCats ? composition : composition.slice(0, 3);
  const necessityList = summary?.spendingByNecessity || [];

  return (
    <div className="ss-dashboard-page" style={{
      display: 'flex',
      flexDirection: 'column',
      gap: 20,
      minHeight: '100vh',
      padding: 0,
      boxSizing: 'border-box',
      background: 'var(--bg-canvas)',
      color: 'var(--text-primary)',
      fontFamily: 'Inter, sans-serif',
    }}>
      <style>{`
        .ss-dashboard-date-range {
          display: flex;
          flex-wrap: wrap;
          align-items: flex-end;
          gap: 12px;
          width: 100%;
          padding-top: 8px;
          position: relative;
          z-index: 1;
        }
        .ss-dashboard-date-field {
          display: flex;
          flex: 1 1 180px;
          flex-direction: column;
          gap: 6px;
          min-width: 160px;
          max-width: 240px;
          color: var(--text-secondary);
          font-size: 12px;
        }
        .ss-dashboard-date-input {
          box-sizing: border-box;
          width: 100%;
          min-height: 40px;
          padding: 8px 12px;
          background: var(--bg-canvas);
          color: var(--text-primary);
          border: 1px solid var(--border-strong);
          border-radius: 6px;
          outline: none;
          cursor: pointer;
          position: relative;
          pointer-events: auto;
          color-scheme: light;
        }
        .ss-dashboard-date-input:focus { border-color: var(--focus-ring) !important; }
        .ss-dashboard-date-input::-webkit-calendar-picker-indicator {
          display: block;
          opacity: 1;
          cursor: pointer;
        }
      `}</style>
      {/* Header Row */}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 28, fontWeight: 400, letterSpacing: '-0.02em', color: 'var(--text-primary)' }}>Financial Overview</h1>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
            {activeRange.startDate && activeRange.endDate
              ? `${formatDateHuman(activeRange.startDate)} – ${formatDateHuman(activeRange.endDate)}`
              : 'All-time ledger summary'}
          </p>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <button type="button" className="ss-btn ss-btn-secondary" onClick={onOpenImport}>
            <><UiIcon name="fileText" /> Import Statement</>
          </button>
          <button type="button" className="ss-btn ss-btn-primary" onClick={onOpenQuickAdd}>
            + Quick Add
          </button>
        </div>
      </div>

      {/* Date Range Selector */}
      <div className="ss-card" style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)', borderRadius: 16, padding: '14px 18px', boxShadow: 'none' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <div className="ss-pills">
            {DATE_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`ss-pill ${preset === p.id ? 'active' : ''}`}
                style={{
                  background: preset === p.id ? 'var(--action-primary-bg)' : 'transparent',
                  border: '1px solid var(--border-hairline)',
                  borderRadius: 999,
                  color: preset === p.id ? 'var(--action-primary-fg)' : 'var(--text-secondary)',
                }}
                onClick={() => handlePresetClick(p.id)}
              >
                {p.label}
              </button>
            ))}
          </div>
          {preset === 'custom' && (
            <div className="ss-dashboard-date-range">
              <label className="ss-dashboard-date-field">
                Start date
                <input
                  type="date"
                  aria-label="Custom range start date"
                  className="ss-dashboard-date-input"
                  value={customRange.startDate}
                  onChange={(e) => setCustomRange((range) => ({ ...range, startDate: e.target.value }))}
                />
              </label>
              <label className="ss-dashboard-date-field">
                End date
                <input
                  type="date"
                  aria-label="Custom range end date"
                  className="ss-dashboard-date-input"
                  value={customRange.endDate}
                  onChange={(e) => setCustomRange((range) => ({ ...range, endDate: e.target.value }))}
                />
              </label>
            </div>
          )}
        </div>
      </div>

      {/* Balance Card */}
      {balances && (
        <section className="ss-card" style={{
          background: 'var(--bg-surface)',
          border: '1px solid var(--border-hairline)',
          borderRadius: 20,
          padding: 28,
          boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.05), 0 24px 48px -12px rgba(0,0,0,0.5)',
        }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16 }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                <span style={{ fontSize: 11, fontWeight: 500, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.12em' }}>
                  Total Available Balance
                </span>
                {!balances.balancesConfigured && (
                  <Badge variant="warning" size="xs">Not Configured</Badge>
                )}
              </div>
              <div className="font-mono" style={{ fontSize: 'clamp(28px, 6vw, 40px)', fontWeight: 700, color: 'var(--text-primary)', fontFamily: 'JetBrains Mono, monospace', whiteSpace: 'nowrap' }}>
                {formatSignedPaiseToINR(balances.totalAvailablePaise)}
              </div>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <button type="button" className="ss-btn ss-btn-secondary ss-btn-sm" onClick={() => setIsTransferOpen(true)}>
                ⇄ Transfer
              </button>
              <button type="button" className="ss-btn ss-btn-secondary ss-btn-sm" onClick={() => setIsAdjustOpen(true)}>
                ± Adjust
              </button>
              <button type="button" className="ss-btn ss-btn-subtle ss-btn-sm" onClick={() => setIsConfigOpen(true)}>
                <><UiIcon name="settings" /> Configure Starting</>
              </button>
            </div>
          </div>

          <div className="ss-grid-2" style={{ marginTop: 18 }}>
            <div className="ss-card-subtle" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-surface-subtle)', border: '1px solid var(--border-hairline)', borderRadius: 12, padding: 16 }}>
              <div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 600 }}>Cash in Hand</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Physical wallet &amp; cash</div>
              </div>
              <div className="font-mono" style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)', fontFamily: 'JetBrains Mono, monospace' }}>
                {formatSignedPaiseToINR(balances.currentCashPaise)}
              </div>
            </div>
            <div className="ss-card-subtle" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-surface-subtle)', border: '1px solid var(--border-hairline)', borderRadius: 12, padding: 16 }}>
              <div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 600 }}>Online &amp; Bank</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>UPI, cards &amp; bank accounts</div>
              </div>
              <div className="font-mono" style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)', fontFamily: 'JetBrains Mono, monospace' }}>
                {formatSignedPaiseToINR(balances.currentOnlinePaise)}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Brand-new empty state */}
      {isBrandNew ? (
        <section className="ss-card" style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)', borderRadius: 16, boxShadow: 'none', textAlign: 'center', padding: '48px 24px' }}>
          <UiIcon name="book" size={36} style={{ marginBottom: 10, color: 'var(--text-secondary)' }} />
          <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 6 }}>Your ledger is ready</h2>
          <p style={{ fontSize: 14, color: 'var(--text-secondary)', maxWidth: 420, margin: '0 auto 20px' }}>
            Record your first income or expense, or import a bank statement CSV to populate your financial overview.
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
            <button type="button" className="ss-btn ss-btn-primary" onClick={onOpenQuickAdd}>
              + Record First Transaction
            </button>
            <button type="button" className="ss-btn ss-btn-secondary" onClick={onOpenImport}>
              <><UiIcon name="fileText" /> Import CSV Statement</>
            </button>
          </div>
        </section>
      ) : (
        <>
          {/* Summary Cards (3-up) */}
          <section className="ss-grid-3" style={{ gap: 16 }}>
            <div className="ss-card" style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)', borderRadius: 16, padding: 20, boxShadow: 'none' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <span style={{ fontSize: 11, fontWeight: 500, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Total Income</span>
                <Badge variant="income" dot>Money In</Badge>
              </div>
              <div className="font-mono" style={{ fontSize: 22, fontWeight: 500, color: 'var(--income-fg)', fontFamily: 'JetBrains Mono, monospace' }}>
                +{formatPaiseToINR(summary?.incomePaise)}
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
                {summary?.incomeCount || 0} transaction(s)
              </div>
            </div>

            <div className="ss-card" style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)', borderRadius: 16, padding: 20, boxShadow: 'none' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <span style={{ fontSize: 11, fontWeight: 500, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Total Expenses</span>
                <Badge variant="expense" dot>Money Out</Badge>
              </div>
              <div className="font-mono" style={{ fontSize: 22, fontWeight: 500, color: 'var(--expense-fg)', fontFamily: 'JetBrains Mono, monospace' }}>
                −{formatPaiseToINR(summary?.expensesPaise)}
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
                {summary?.expenseCount || 0} transaction(s)
              </div>
            </div>

            <div className="ss-card" style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)', borderRadius: 16, padding: 20, boxShadow: 'none' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <span style={{ fontSize: 11, fontWeight: 500, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Net Cash Flow</span>
                <Badge
                  variant={
                    (summary?.netCashFlowPaise || 0) > 0
                      ? 'income'
                      : (summary?.netCashFlowPaise || 0) < 0
                      ? 'expense'
                      : 'neutral'
                  }
                >
                  {(summary?.netCashFlowPaise || 0) > 0 ? 'Surplus' : (summary?.netCashFlowPaise || 0) < 0 ? 'Deficit' : 'Neutral'}
                </Badge>
              </div>
              <div
                className="font-mono"
                style={{
                  fontSize: 22,
                  fontWeight: 500,
                  color: 'var(--text-primary)',
                  fontFamily: 'JetBrains Mono, monospace',
                }}
              >
                {formatSignedPaiseToINR(summary?.netCashFlowPaise)}
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
                Income minus expenses
              </div>
            </div>
          </section>

          {/* Breakdown Grid */}
          <section className="ss-grid-dashboard" style={{ gridTemplateColumns: '2fr 1fr', gap: 16, alignItems: 'start' }}>
            {/* Spending Composition */}
            <div className="ss-card" style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)', borderRadius: 16, padding: 20, boxShadow: 'none' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <div>
                  <h2 style={{ fontSize: 14, fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-secondary)', marginBottom: 20 }}>Spending Composition</h2>
                  <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Top expense categories in period</p>
                </div>
                {composition.length > 3 && (
                  <button
                    type="button"
                    className="ss-btn ss-btn-subtle ss-btn-sm"
                    onClick={() => setShowAllCats((v) => !v)}
                  >
                    {showAllCats ? 'Show less' : `View all (${composition.length})`}
                  </button>
                )}
              </div>

              {composition.length === 0 ? (
                <p style={{ fontSize: 14, color: 'var(--text-secondary)', padding: '20px 0' }}>
                  No expenses recorded in this date range.
                </p>
              ) : (
                <>
                  {/* Stacked bar */}
                  <div style={{ display: 'flex', height: 10, borderRadius: 999, overflow: 'hidden', background: 'var(--bg-surface-subtle)', marginBottom: 16 }}>
                    {composition.map((c) => (
                      <div
                        key={c.categoryId || c.categoryName}
                        title={`${c.categoryName}: ${c.sharePercentage}%`}
                        style={{
                          width: `${Math.max(c.sharePercentage, 1)}%`,
                          backgroundColor: c.categoryColor || '#64748b',
                        }}
                      />
                    ))}
                  </div>

                  <div className="ss-divide-list">
                    {visibleComposition.map((c) => (
                      <button
                        key={c.categoryId || c.categoryName}
                        type="button"
                        onClick={() =>
                          onNavigateLedger({
                            categoryId: c.categoryId,
                            startDate: activeRange.startDate,
                            endDate: activeRange.endDate,
                          })
                        }
                        style={{
                          width: '100%',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '10px 4px',
                          background: 'transparent',
                          border: 'none',
                          color: 'inherit',
                          cursor: 'pointer',
                          textAlign: 'left',
                          transition: 'background 0.2s ease',
                        }}
                        onMouseEnter={(event) => { event.currentTarget.style.background = 'var(--bg-surface-subtle)'; }}
                        onMouseLeave={(event) => { event.currentTarget.style.background = 'transparent'; }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <span
                            style={{
                              width: 30,
                              height: 30,
                              borderRadius: 8,
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              background: `${c.categoryColor || '#64748b'}20`,
                              fontSize: 15,
                            }}
                          >
                            <CategoryIcon value={c.categoryIcon} size={16} />
                          </span>
                          <div>
                            <div style={{ fontSize: 13, fontWeight: 600 }}>{c.categoryName}</div>
                            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{c.count} txn(s)</div>
                          </div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <div className="font-mono" style={{ fontSize: 13, fontWeight: 600 }}>
                            {formatPaiseToINR(c.amountPaise)}
                          </div>
                          <div className="font-mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                            {c.sharePercentage}%
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Spending by Necessity */}
            <div className="ss-card" style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)', borderRadius: 16, padding: 20, boxShadow: 'none' }}>
              <div style={{ marginBottom: 14 }}>
                <h2 style={{ fontSize: 14, fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-secondary)', marginBottom: 20 }}>Spending by Necessity</h2>
                <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Essential vs. Optional vs. Luxury split</p>
              </div>

              <div style={{ display: 'flex', height: 10, borderRadius: 999, overflow: 'hidden', background: 'var(--bg-surface-subtle)', marginBottom: 16 }}>
                {necessityList.map((n) => (
                  <div
                    key={n.necessity}
                    title={`${n.label}: ${n.sharePercentage}%`}
                    style={{
                      width: `${n.sharePercentage}%`,
                      backgroundColor: NECESSITY_COLORS[n.necessity] || '#64748b',
                    }}
                  />
                ))}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {necessityList.map((n) => (
                  <button
                    key={n.necessity}
                    type="button"
                    className="ss-card-subtle"
                    onClick={() =>
                      onNavigateLedger({
                        necessity: n.necessity,
                        startDate: activeRange.startDate,
                        endDate: activeRange.endDate,
                      })
                    }
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      width: '100%',
                      cursor: 'pointer',
                      textAlign: 'left',
                      color: 'inherit',
                      transition: 'background 0.2s ease',
                    }}
                    onMouseEnter={(event) => { event.currentTarget.style.background = 'var(--bg-surface-subtle)'; }}
                    onMouseLeave={(event) => { event.currentTarget.style.background = 'var(--bg-canvas)'; }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <Badge variant={n.necessity} dot>{n.label}</Badge>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <span className="font-mono" style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        {n.sharePercentage}%
                      </span>
                      <span className="font-mono" style={{ fontSize: 14, fontWeight: 700 }}>
                        {formatPaiseToINR(n.amountPaise)}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Recent Activity */}
          <section className="ss-card" style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)', borderRadius: 16, padding: 24, boxShadow: 'none' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <div>
                <h2 style={{ fontSize: 14, fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-secondary)', marginBottom: 20 }}>Recent Activity</h2>
                <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Latest entries in selected range</p>
              </div>
              <button
                type="button"
                className="ss-btn ss-btn-secondary ss-btn-sm"
                onClick={() => onNavigateLedger(null)}
              >
                View all in Ledger →
              </button>
            </div>

            {(!summary?.recentTransactions || summary.recentTransactions.length === 0) ? (
              <p style={{ fontSize: 14, color: 'var(--text-secondary)', padding: '16px 0' }}>
                No transactions in this period.
              </p>
            ) : (
              <div className="ss-divide-list">
                {summary.recentTransactions.map((tx) => (
                  <div
                    key={tx._id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                      padding: '12px 0',
                      borderBottom: '1px solid var(--border-hairline)',
                      transition: 'background 0.2s ease',
                    }}
                    onMouseEnter={(event) => { event.currentTarget.style.background = 'var(--bg-surface-subtle)'; }}
                    onMouseLeave={(event) => { event.currentTarget.style.background = 'transparent'; }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                      <span
                        style={{
                          width: 34,
                          height: 34,
                          borderRadius: 8,
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          background: `${tx.categoryId?.color || '#64748b'}20`,
                          fontSize: 16,
                          flexShrink: 0,
                        }}
                      >
                        <CategoryIcon value={tx.categoryId?.icon} size={16} />
                      </span>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 13, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {tx.description || tx.categoryId?.name || 'Transaction'}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginTop: 2 }}>
                          <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                            {formatDateHuman(tx.transactionDate)} · {tx.categoryId?.name || 'Uncategorized'}
                          </span>
                          {tx.paymentMethod && (
                            <Badge variant={tx.paymentMethod} size="xs">{tx.paymentMethod.toUpperCase()}</Badge>
                          )}
                          {tx.necessity && (
                            <Badge variant={tx.necessity} size="xs">{tx.necessity}</Badge>
                          )}
                        </div>
                      </div>
                    </div>
                    <div
                      className="font-mono"
                      style={{
                        fontSize: 14,
                        fontWeight: 700,
                        color: tx.type === 'income' ? 'var(--income-fg)' : 'var(--expense-fg)',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {tx.type === 'income' ? '+' : '−'}
                      {formatPaiseToINR(tx.amountPaise)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}

      {/* Balance Modals */}
      <ConfigureStartingBalancesModal
        isOpen={isConfigOpen}
        onClose={() => setIsConfigOpen(false)}
        onSaved={(data) => setBalances(data)}
        initialCashPaise={balances?.startingCashPaise || 0}
        initialOnlinePaise={balances?.startingOnlinePaise || 0}
      />
      <BalanceTransferModal
        isOpen={isTransferOpen}
        onClose={() => setIsTransferOpen(false)}
        onSaved={(data) => setBalances(data)}
      />
      <BalanceAdjustModal
        isOpen={isAdjustOpen}
        onClose={() => setIsAdjustOpen(false)}
        onSaved={(data) => setBalances(data)}
      />
    </div>
  );
}
