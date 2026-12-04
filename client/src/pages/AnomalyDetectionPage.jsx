import React, { useState, useEffect, useCallback } from 'react';
import api from '../api/axios';
import {
  formatPaiseToINR,
  formatDateHuman,
  resolveDateRangePreset,
  toInputDate,
} from '../utils/format';
import { Badge } from '../components/Badge';
import { CategoryIcon, UiIcon } from '../components/UiIcon';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
  CartesianGrid,
} from 'recharts';

const FILTER_PRESETS = [
  { id: 'this_month', label: 'This Month' },
  { id: 'last_month', label: 'Last Month' },
  { id: 'last_30_days', label: 'Last 30 Days' },
  { id: 'last_3_months', label: 'Last 3 Months' },
  { id: 'last_6_months', label: 'Last 6 Months' },
  { id: 'this_year', label: 'This Year' },
  { id: 'lifetime', label: 'Lifetime' },
  { id: 'custom', label: 'Custom' },
];

const SEVERITY_COLORS = {
  critical: { bg: '#fee2e2', border: '#fca5a5', fg: '#991b1b', dot: '#ef4444', label: 'Critical' },
  high: { bg: '#ffedd5', border: '#fed7aa', fg: '#9a3412', dot: '#f97316', label: 'High' },
  medium: { bg: '#fef3c7', border: '#fde68a', fg: '#854d0e', dot: '#eab308', label: 'Medium' },
};

export default function AnomalyDetectionPage({ onBack }) {
  const [preset, setPreset] = useState('lifetime');
  const [customRange, setCustomRange] = useState(() => resolveDateRangePreset('lifetime'));
  const [severityFilter, setSeverityFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [methodFilter, setMethodFilter] = useState('all');

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState(null);
  const [activeTab, setActiveTab] = useState('flagged'); // 'flagged', 'daily', 'methods'

  const activeRange = preset === 'custom' ? customRange : resolveDateRangePreset(preset);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (activeRange.startDate) params.startDate = activeRange.startDate;
      if (activeRange.endDate) params.endDate = activeRange.endDate;
      if (severityFilter !== 'all') params.severity = severityFilter;
      if (statusFilter !== 'all') params.status = statusFilter;
      if (methodFilter !== 'all') params.method = methodFilter;

      try {
        params.timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata';
      } catch (e) {
        params.timezone = 'Asia/Kolkata';
      }

      const res = await api.get('/analytics/anomaly-detection', { params });
      setData(res.data);
    } catch (err) {
      console.error('Failed to load anomaly detection data:', err);
      setError(err.response?.data?.error || 'Failed to calculate anomaly detection.');
    } finally {
      setLoading(false);
    }
  }, [activeRange.startDate, activeRange.endDate, severityFilter, statusFilter, methodFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handlePresetClick = (id) => {
    setPreset(id);
    if (id !== 'custom') {
      setCustomRange(resolveDateRangePreset(id));
    }
  };

  const handleUpdateStatus = async (txId, newStatus) => {
    setUpdatingId(txId);
    try {
      await api.patch(`/analytics/anomaly-detection/${txId}/review`, { status: newStatus });
      // Update local state smoothly
      setData((prev) => {
        if (!prev) return prev;
        const updatedList = prev.flaggedTransactions.map((tx) =>
          tx._id === txId ? { ...tx, reviewStatus: newStatus } : tx
        );

        let reviewedCount = 0;
        let dismissedCount = 0;
        let pendingReviewCount = 0;
        for (const t of updatedList) {
          if (t.reviewStatus === 'reviewed') reviewedCount++;
          else if (t.reviewStatus === 'dismissed') dismissedCount++;
          else pendingReviewCount++;
        }

        return {
          ...prev,
          flaggedTransactions: updatedList,
          summary: {
            ...prev.summary,
            reviewedCount,
            dismissedCount,
            pendingReviewCount,
          },
        };
      });
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to update review status.');
    } finally {
      setUpdatingId(null);
    }
  };

  const summary = data?.summary;
  const stats = data?.statistics;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24, paddingBottom: 48 }}>
      {/* Top Header */}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
            <h1 style={{ fontSize: 24, fontWeight: 700, letterSpacing: '-0.02em', margin: 0 }}>
              Anomaly Detection
            </h1>
            <Badge variant="warning" dot>Feature 4 · Statistical Engine</Badge>
          </div>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: 0 }}>
            Automated detection of irregular expenditures via Z-score, Interquartile Range (IQR), category baselines, and daily spend spikes.
          </p>
        </div>

        <button type="button" className="ss-btn ss-btn-secondary ss-btn-sm" onClick={onBack}>
          ← Back to Analytics
        </button>
      </div>

      {/* Date Range & Parameter Filter Bar */}
      <section className="ss-card" style={{ padding: '14px 18px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <div className="ss-pills">
            {FILTER_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`ss-pill ${preset === p.id ? 'active' : ''}`}
                onClick={() => handlePresetClick(p.id)}
              >
                {p.label}
              </button>
            ))}
          </div>

          {preset === 'custom' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <input
                type="date"
                className="ss-input"
                style={{ width: 'auto', padding: '5px 10px' }}
                value={customRange.startDate || toInputDate()}
                onChange={(e) => setCustomRange((r) => ({ ...r, startDate: e.target.value }))}
              />
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>to</span>
              <input
                type="date"
                className="ss-input"
                style={{ width: 'auto', padding: '5px 10px' }}
                value={customRange.endDate || toInputDate()}
                onChange={(e) => setCustomRange((r) => ({ ...r, endDate: e.target.value }))}
              />
            </div>
          )}
        </div>

        {/* Secondary Filter Row: Severity, Method, Review Status */}
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--border-hairline)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
              <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Severity:</span>
              <select
                className="ss-select"
                style={{ width: 'auto', padding: '3px 8px', fontSize: 11 }}
                value={severityFilter}
                onChange={(e) => setSeverityFilter(e.target.value)}
              >
                <option value="all">All Severities</option>
                <option value="critical">Critical Only</option>
                <option value="high">High Only</option>
                <option value="medium">Medium Only</option>
              </select>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
              <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Method:</span>
              <select
                className="ss-select"
                style={{ width: 'auto', padding: '3px 8px', fontSize: 11 }}
                value={methodFilter}
                onChange={(e) => setMethodFilter(e.target.value)}
              >
                <option value="all">All Detectors</option>
                <option value="zscore">Z-Score (≥1.5σ)</option>
                <option value="iqr">IQR Outliers</option>
                <option value="category">Category Outliers</option>
                <option value="dailySpike">Daily Spend Spikes</option>
              </select>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
              <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Status:</span>
              <select
                className="ss-select"
                style={{ width: 'auto', padding: '3px 8px', fontSize: 11 }}
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="all">All Review Statuses</option>
                <option value="pending">Pending Review</option>
                <option value="reviewed">Reviewed</option>
                <option value="dismissed">Dismissed</option>
              </select>
            </div>
          </div>

          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            Range: <strong>{activeRange.startDate && activeRange.endDate ? `${formatDateHuman(activeRange.startDate)} – ${formatDateHuman(activeRange.endDate)}` : 'Lifetime History'}</strong>
          </div>
        </div>
      </section>

      {error && <div className="ss-alert-error">{error}</div>}

      {loading && !data ? (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '64px 0', gap: 12 }}>
          <div className="ss-spinner" />
          <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Executing statistical anomaly detection algorithms…</span>
        </div>
      ) : data?.insufficientData ? (
        <section className="ss-card" style={{ textAlign: 'center', padding: '48px 24px' }}>
          <UiIcon name="shield" size={36} style={{ marginBottom: 12, color: 'var(--text-secondary)' }} />
          <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 6 }}>Insufficient Data for Anomaly Detection</h2>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', maxWidth: 440, margin: '0 auto 16px' }}>
            {data.message}
          </p>
        </section>
      ) : (
        <>
          {/* 4 Summary Cards */}
          <div className="ss-grid-4" style={{ gap: 14 }}>
            {/* Total Anomalies */}
            <div className="ss-card" style={{ borderLeft: '3px solid #ef4444' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>
                  Total Flagged
                </span>
                <Badge variant="warning" size="xs">{summary?.totalAnomaliesCount} Items</Badge>
              </div>
              <div className="font-mono" style={{ fontSize: 24, fontWeight: 700 }}>
                {summary?.totalAnomaliesCount}
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 6, fontSize: 11 }}>
                <span style={{ color: '#ef4444', fontWeight: 600 }}>{summary?.criticalCount} Critical</span>
                <span style={{ color: '#f97316', fontWeight: 600 }}>{summary?.highCount} High</span>
                <span style={{ color: '#eab308', fontWeight: 600 }}>{summary?.mediumCount} Medium</span>
              </div>
            </div>

            {/* Outlier Outflow */}
            <div className="ss-card" style={{ borderLeft: '3px solid #f97316' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>
                  Anomalous Outflow
                </span>
                <Badge variant="expense" size="xs">{summary?.anomalousSpendPercentage}% of Spend</Badge>
              </div>
              <div className="font-mono" style={{ fontSize: 24, fontWeight: 700, color: 'var(--expense-fg)' }}>
                {formatPaiseToINR(summary?.totalAnomalousSpendPaise)}
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 6 }}>
                Out of {formatPaiseToINR(summary?.totalSpendPaise)} total spend
              </div>
            </div>

            {/* Statistical Baseline */}
            <div className="ss-card" style={{ borderLeft: '3px solid #3b82f6' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>
                  Statistical Baseline
                </span>
                <Badge variant="essential" size="xs">σ = {formatPaiseToINR(stats?.stdDevPaise)}</Badge>
              </div>
              <div className="font-mono" style={{ fontSize: 24, fontWeight: 700 }}>
                {formatPaiseToINR(stats?.meanPaise)}
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 6 }}>
                Median: <strong>{formatPaiseToINR(stats?.medianPaise)}</strong> · Upper IQR Fence: <strong>{formatPaiseToINR(stats?.iqrUpperFencePaise)}</strong>
              </div>
            </div>

            {/* Review Status Progress */}
            <div className="ss-card" style={{ borderLeft: '3px solid #10b981' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>
                  Review Status
                </span>
                <Badge variant="income" size="xs">{summary?.reviewedCount} Reviewed</Badge>
              </div>
              <div className="font-mono" style={{ fontSize: 24, fontWeight: 700 }}>
                {summary?.pendingReviewCount} Pending
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 6 }}>
                {summary?.dismissedCount} Dismissed as expected
              </div>
            </div>
          </div>

          {/* Statistical Method Explanations 4-up */}
          <div className="ss-grid-4" style={{ gap: 12 }}>
            <div className="ss-card-subtle" style={{ padding: '12px 14px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                <strong style={{ fontSize: 12 }}>1. Z-Score Model</strong>
                <Badge variant="warning" size="xs">{data.methodsBreakdown?.zscore} Flags</Badge>
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                Measures standard deviations (Z = (X - mean) / stdDev). Flags transactions with Z ≥ 1.5σ and critical outliers with Z ≥ 3.0σ.
              </div>
            </div>

            <div className="ss-card-subtle" style={{ padding: '12px 14px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                <strong style={{ fontSize: 12 }}>2. IQR Upper Fence</strong>
                <Badge variant="warning" size="xs">{data.methodsBreakdown?.iqr} Flags</Badge>
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                Non-parametric Tukey fence: Q3 + 1.5 × IQR (₹{(stats?.iqrUpperFencePaise / 100).toFixed(0)}). Robust against skewed distributions.
              </div>
            </div>

            <div className="ss-card-subtle" style={{ padding: '12px 14px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                <strong style={{ fontSize: 12 }}>3. Category Deviation</strong>
                <Badge variant="warning" size="xs">{data.methodsBreakdown?.category} Flags</Badge>
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                Category-normalized thresholds (Z_cat ≥ 2.0σ). Catches ₹2,500 groceries even if normal for travel.
              </div>
            </div>

            <div className="ss-card-subtle" style={{ padding: '12px 14px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                <strong style={{ fontSize: 12 }}>4. Daily Spend Spikes</strong>
                <Badge variant="warning" size="xs">{data.methodsBreakdown?.dailySpike} Flags</Badge>
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                Flags days exceeding mean_daily + 2σ_daily (threshold: ₹{(stats?.dailyThresholdPaise / 100).toFixed(0)}/day) and major single-ticket contributors.
              </div>
            </div>
          </div>

          {/* Section Tabs: Flagged Transactions vs Daily Anomalies */}
          <div className="ss-card" style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{ display: 'flex', borderBottom: '1px solid var(--border-hairline)', background: 'var(--bg-surface-subtle)', padding: '8px 16px', gap: 8 }}>
              <button
                type="button"
                className={`ss-pill ${activeTab === 'flagged' ? 'active' : ''}`}
                style={{ padding: '4px 12px', fontSize: 12 }}
                onClick={() => setActiveTab('flagged')}
              >
                Flagged Transactions ({data.flaggedTransactions?.length || 0})
              </button>
              <button
                type="button"
                className={`ss-pill ${activeTab === 'daily' ? 'active' : ''}`}
                style={{ padding: '4px 12px', fontSize: 12 }}
                onClick={() => setActiveTab('daily')}
              >
                Daily Spending Spikes ({data.dailyAnomalies?.length || 0})
              </button>
            </div>

            {/* TAB 1: FLAGGED TRANSACTIONS */}
            {activeTab === 'flagged' && (
              <div style={{ padding: 18 }}>
                {data.flaggedTransactions?.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '36px 12px', color: 'var(--text-muted)' }}>
                    No anomalies match the selected filters.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {data.flaggedTransactions.map((tx) => {
                      const sev = SEVERITY_COLORS[tx.severity] || SEVERITY_COLORS.medium;
                      const isUpdating = updatingId === tx._id;

                      return (
                        <div
                          key={tx._id}
                          style={{
                            padding: '16px',
                            borderRadius: 10,
                            background: 'var(--bg-surface)',
                            border: `1px solid ${sev.border}`,
                            boxShadow: 'var(--shadow-xs)',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 10,
                          }}
                        >
                          {/* Row 1: Badges, Merchant & Amount */}
                          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                              <span
                                style={{
                                  fontSize: 10,
                                  fontWeight: 700,
                                  textTransform: 'uppercase',
                                  padding: '2px 8px',
                                  borderRadius: 4,
                                  backgroundColor: sev.bg,
                                  color: sev.fg,
                                  border: `1px solid ${sev.border}`,
                                }}
                              >
                                {tx.severity}
                              </span>

                              <CategoryIcon value={tx.categoryIcon} size={16} />
                              <span style={{ fontWeight: 700, fontSize: 14 }}>{tx.description}</span>
                              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>({tx.categoryName})</span>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                              <span className="font-mono" style={{ fontSize: 18, fontWeight: 700, color: 'var(--expense-fg)' }}>
                                {formatPaiseToINR(tx.amountPaise)}
                              </span>

                              {/* Review Status Pill */}
                              <span
                                style={{
                                  fontSize: 11,
                                  fontWeight: 600,
                                  padding: '3px 8px',
                                  borderRadius: 6,
                                  background: tx.reviewStatus === 'reviewed' ? 'var(--income-bg)' : tx.reviewStatus === 'dismissed' ? 'var(--bg-surface-subtle)' : 'var(--status-warning-bg)',
                                  color: tx.reviewStatus === 'reviewed' ? 'var(--income-fg)' : tx.reviewStatus === 'dismissed' ? 'var(--text-muted)' : 'var(--status-warning-fg)',
                                  border: `1px solid ${tx.reviewStatus === 'reviewed' ? 'var(--income-border)' : 'var(--border-hairline)'}`,
                                }}
                              >
                                {tx.reviewStatus === 'reviewed'
                                  ? <><UiIcon name="check" size={13} /> Reviewed</>
                                  : tx.reviewStatus === 'dismissed'
                                    ? <><UiIcon name="x" size={13} /> Dismissed</>
                                    : <><UiIcon name="hourglass" size={13} /> Pending Review</>}
                              </span>
                            </div>
                          </div>

                          {/* Row 2: Explanations and Trigger Reasons */}
                          <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.5, background: 'var(--bg-surface-subtle)', padding: '8px 12px', borderRadius: 6 }}>
                            <strong>Analysis:</strong> {tx.explanation}
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
                              {tx.detectedReasons?.map((r, i) => (
                                <span
                                  key={i}
                                  style={{
                                    fontSize: 10,
                                    padding: '2px 6px',
                                    borderRadius: 4,
                                    background: 'var(--bg-surface)',
                                    border: '1px solid var(--border-subtle)',
                                    color: 'var(--text-primary)',
                                  }}
                                  title={r.detail}
                                >
                                  {r.label}
                                </span>
                              ))}
                            </div>
                          </div>

                          {/* Row 3: Meta & Interactive Review Action Buttons */}
                          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8, fontSize: 11, color: 'var(--text-muted)' }}>
                            <div>
                              <span>Date: <strong>{formatDateHuman(tx.transactionDate)}</strong></span>
                              {tx.hasTime && tx.time && <span> at <strong>{tx.time}</strong></span>}
                              {tx.paymentMethod && <span> · Method: <strong>{tx.paymentMethod.toUpperCase()}</strong></span>}
                            </div>

                            <div style={{ display: 'flex', gap: 6 }}>
                              {tx.reviewStatus !== 'reviewed' && (
                                <button
                                  type="button"
                                  className="ss-btn ss-btn-secondary ss-btn-xs"
                                  disabled={isUpdating}
                                  onClick={() => handleUpdateStatus(tx._id, 'reviewed')}
                                  title="Mark this transaction as reviewed and verified"
                                >
                                  ✓ Mark Reviewed
                                </button>
                              )}
                              {tx.reviewStatus !== 'dismissed' && (
                                <button
                                  type="button"
                                  className="ss-btn ss-btn-subtle ss-btn-xs"
                                  disabled={isUpdating}
                                  onClick={() => handleUpdateStatus(tx._id, 'dismissed')}
                                  title="Dismiss alert — expected transaction"
                                >
                                  ✕ Dismiss
                                </button>
                              )}
                              {tx.reviewStatus !== 'pending' && (
                                <button
                                  type="button"
                                  className="ss-btn ss-btn-subtle ss-btn-xs"
                                  disabled={isUpdating}
                                  onClick={() => handleUpdateStatus(tx._id, 'pending')}
                                  title="Revert status to pending review"
                                >
                                  Revert to Pending
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: DAILY SPENDING SPIKES */}
            {activeTab === 'daily' && (
              <div style={{ padding: 18 }}>
                <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 14 }}>
                  Days where total spending breached the 2σ statistical spike barrier (₹{(stats?.dailyThresholdPaise / 100).toFixed(2)}/day, normal avg: ₹{(stats?.dailyMeanPaise / 100).toFixed(2)}/day).
                </p>

                {data.dailyAnomalies?.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '36px 12px', color: 'var(--text-muted)' }}>
                    No daily spending spikes detected in this range.
                  </div>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 12 }}>
                    {data.dailyAnomalies.map((day) => (
                      <div
                        key={day.date}
                        className="ss-card-subtle"
                        style={{ borderLeft: '3px solid #ea580c', padding: 14 }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                          <span style={{ fontSize: 13, fontWeight: 700 }}>{formatDateHuman(day.date)}</span>
                          <Badge variant="warning" size="xs">{day.spikeMultiplier}× Normal Daily</Badge>
                        </div>
                        <div className="font-mono" style={{ fontSize: 20, fontWeight: 700, color: 'var(--expense-fg)' }}>
                          {formatPaiseToINR(day.totalAmountPaise)}
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
                          {day.transactionCount} transaction(s) · Daily Avg: {formatPaiseToINR(day.dailyAveragePaise)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
