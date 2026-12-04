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
  LineChart,
  Line,
  PieChart,
  Pie,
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

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export default function SpendingBehaviourPage({ onOpenQuickAdd, onOpenImport, onBack }) {
  const [preset, setPreset] = useState('this_month');
  const [customRange, setCustomRange] = useState(() => resolveDateRangePreset('this_month'));
  const [activeTab, setActiveTab] = useState('all'); // 'all', 'weekday', 'calendar', 'time', 'atv'

  // Module state
  const [loading, setLoading] = useState(true);
  const [weekdayData, setWeekdayData] = useState(null);
  const [calendarData, setCalendarData] = useState(null);
  const [timePeriodData, setTimePeriodData] = useState(null);
  const [atvData, setAtvData] = useState(null);
  const [error, setError] = useState('');

  // Calendar specific navigation state
  const today = new Date();
  const [calYear, setCalYear] = useState(today.getFullYear());
  const [calMonth, setCalMonth] = useState(today.getMonth() + 1);
  const [hoveredDay, setHoveredDay] = useState(null);

  const activeRange = preset === 'custom' ? customRange : resolveDateRangePreset(preset);

  // Fetch all analytics data based on date filters
  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (activeRange.startDate) params.startDate = activeRange.startDate;
      if (activeRange.endDate) params.endDate = activeRange.endDate;
      try {
        params.timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata';
      } catch (e) {
        params.timezone = 'Asia/Kolkata';
      }

      const [wwRes, timeRes, atvRes] = await Promise.all([
        api.get('/analytics/spending-behaviour/weekday-weekend', { params }),
        api.get('/analytics/spending-behaviour/time-period', { params }),
        api.get('/analytics/spending-behaviour/average-transaction', { params }),
      ]);

      setWeekdayData(wwRes.data);
      setTimePeriodData(timeRes.data);
      setAtvData(atvRes.data);
    } catch (err) {
      console.error('Failed to load spending behaviour analytics:', err);
      setError(err.response?.data?.error || 'Failed to calculate analytics data.');
    } finally {
      setLoading(false);
    }
  }, [activeRange.startDate, activeRange.endDate]);

  // Calendar data loader (can be navigated independently of global date filter)
  const loadCalendarMonth = useCallback(async (year, month) => {
    try {
      const params = { year, month };
      try {
        params.timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata';
      } catch (e) {
        params.timezone = 'Asia/Kolkata';
      }
      const res = await api.get('/analytics/spending-behaviour/daily-pattern', { params });
      setCalendarData(res.data);
    } catch (err) {
      console.error('Failed to load calendar daily pattern:', err);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    loadCalendarMonth(calYear, calMonth);
  }, [calYear, calMonth, loadCalendarMonth]);

  const handlePresetClick = (id) => {
    setPreset(id);
    if (id !== 'custom') {
      const resolved = resolveDateRangePreset(id);
      setCustomRange(resolved);
      // If user selected this_month or last_month, also sync the calendar
      if (id === 'this_month') {
        const d = new Date();
        setCalYear(d.getFullYear());
        setCalMonth(d.getMonth() + 1);
      } else if (id === 'last_month') {
        const d = new Date();
        d.setMonth(d.getMonth() - 1);
        setCalYear(d.getFullYear());
        setCalMonth(d.getMonth() + 1);
      }
    }
  };

  const handlePrevCalMonth = () => {
    if (calMonth === 1) {
      setCalYear((y) => y - 1);
      setCalMonth(12);
    } else {
      setCalMonth((m) => m - 1);
    }
  };

  const handleNextCalMonth = () => {
    if (calMonth === 12) {
      setCalYear((y) => y + 1);
      setCalMonth(1);
    } else {
      setCalMonth((m) => m + 1);
    }
  };

  const handleResetCalCurrent = () => {
    const d = new Date();
    setCalYear(d.getFullYear());
    setCalMonth(d.getMonth() + 1);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24, paddingBottom: 48 }}>
      {/* Page Header */}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
            <h1 style={{ fontSize: 24, fontWeight: 700, letterSpacing: '-0.02em', margin: 0 }}>
              Spending Behaviour Analysis
            </h1>
            <Badge variant="essential" dot>Feature 3 · Live Analytics</Badge>
          </div>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: 0 }}>
            In-depth historical spending pattern discovery, weekday vs. weekend variances, calendar intensity, and ATV trends.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          {onBack && (
            <button type="button" className="ss-btn ss-btn-secondary ss-btn-sm" onClick={onBack}>
              ← Back to Analytics
            </button>
          )}
          <button type="button" className="ss-btn ss-btn-secondary ss-btn-sm" onClick={onOpenImport}>
            <><UiIcon name="fileText" /> Import Statement</>
          </button>
          <button type="button" className="ss-btn ss-btn-primary ss-btn-sm" onClick={onOpenQuickAdd}>
            + Quick Add
          </button>
        </div>
      </div>

      {/* Global Interactive Date Filter Bar */}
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

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, paddingTop: 10, borderTop: '1px solid var(--border-hairline)', fontSize: 12, color: 'var(--text-secondary)' }}>
          <span>
            Active Range: <strong>{activeRange.startDate && activeRange.endDate ? `${formatDateHuman(activeRange.startDate)} – ${formatDateHuman(activeRange.endDate)}` : 'Lifetime Ledger'}</strong>
          </span>
          <div className="ss-pills">
            <button
              type="button"
              className={`ss-pill ${activeTab === 'all' ? 'active' : ''}`}
              style={{ padding: '3px 10px', fontSize: 11 }}
              onClick={() => setActiveTab('all')}
            >
              All Sections
            </button>
            <button
              type="button"
              className={`ss-pill ${activeTab === 'weekday' ? 'active' : ''}`}
              style={{ padding: '3px 10px', fontSize: 11 }}
              onClick={() => setActiveTab('weekday')}
            >
              Weekday vs Weekend
            </button>
            <button
              type="button"
              className={`ss-pill ${activeTab === 'calendar' ? 'active' : ''}`}
              style={{ padding: '3px 10px', fontSize: 11 }}
              onClick={() => setActiveTab('calendar')}
            >
              Calendar Heatmap
            </button>
            <button
              type="button"
              className={`ss-pill ${activeTab === 'time' ? 'active' : ''}`}
              style={{ padding: '3px 10px', fontSize: 11 }}
              onClick={() => setActiveTab('time')}
            >
              Time of Day
            </button>
            <button
              type="button"
              className={`ss-pill ${activeTab === 'atv' ? 'active' : ''}`}
              style={{ padding: '3px 10px', fontSize: 11 }}
              onClick={() => setActiveTab('atv')}
            >
              Average Transaction
            </button>
          </div>
        </div>
      </section>

      {error && <div className="ss-alert-error">{error}</div>}

      {loading && !weekdayData ? (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '64px 0', gap: 12 }}>
          <div className="ss-spinner" />
          <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Calculating spending behaviour analytics…</span>
        </div>
      ) : (
        <>
          {/* ========================================================================= */}
          {/* FEATURE A: WEEKDAY VS WEEKEND SPENDING ANALYSIS */}
          {/* ========================================================================= */}
          {(activeTab === 'all' || activeTab === 'weekday') && weekdayData && (
            <section className="ss-card" id="weekday-section">
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 16 }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <UiIcon name="scale" size={20} />
                    <h2 style={{ fontSize: 18, fontWeight: 700, margin: 0 }}>Feature A: Weekday vs Weekend Analysis</h2>
                  </div>
                  <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: '4px 0 0' }}>
                    Comparing spending density between Monday–Friday and Saturday–Sunday using calendar-day normalized averages.
                  </p>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Badge variant={weekdayData.comparison?.higherDayType === 'weekend' ? 'warning' : 'essential'}>
                    {weekdayData.comparison?.higherDayType === 'weekend' ? 'Higher Spend on Weekends' : 'Higher Spend on Weekdays'}
                  </Badge>
                </div>
              </div>

              {/* 3 Metric Comparison Cards */}
              <div className="ss-grid-3" style={{ gap: 14, marginBottom: 18 }}>
                {/* Weekday Card */}
                <div className="ss-card-subtle" style={{ borderLeft: '3px solid #3b82f6' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)' }}>Weekdays (Mon–Fri)</span>
                    <Badge variant="essential" size="xs">{weekdayData.weekdays?.calendarDaysCount} Calendar Days</Badge>
                  </div>
                  <div className="font-mono" style={{ fontSize: 22, fontWeight: 700, color: 'var(--text-primary)' }}>
                    {formatPaiseToINR(weekdayData.weekdays?.totalExpenditurePaise)}
                  </div>
                  <div style={{ marginTop: 8, fontSize: 12, color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>Average Daily Spend:</span>
                      <strong className="font-mono">{formatPaiseToINR(weekdayData.weekdays?.dailyAveragePaise)}/day</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>Transactions:</span>
                      <span className="font-mono">{weekdayData.weekdays?.transactionCount} txs (ATV: {formatPaiseToINR(weekdayData.weekdays?.averageTransactionValuePaise)})</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>Share of Total Spend:</span>
                      <span className="font-mono">{weekdayData.weekdays?.sharePercentage}%</span>
                    </div>
                  </div>
                </div>

                {/* Weekend Card */}
                <div className="ss-card-subtle" style={{ borderLeft: '3px solid #f59e0b' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)' }}>Weekends (Sat–Sun)</span>
                    <Badge variant="warning" size="xs">{weekdayData.weekends?.calendarDaysCount} Calendar Days</Badge>
                  </div>
                  <div className="font-mono" style={{ fontSize: 22, fontWeight: 700, color: 'var(--text-primary)' }}>
                    {formatPaiseToINR(weekdayData.weekends?.totalExpenditurePaise)}
                  </div>
                  <div style={{ marginTop: 8, fontSize: 12, color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>Average Daily Spend:</span>
                      <strong className="font-mono">{formatPaiseToINR(weekdayData.weekends?.dailyAveragePaise)}/day</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>Transactions:</span>
                      <span className="font-mono">{weekdayData.weekends?.transactionCount} txs (ATV: {formatPaiseToINR(weekdayData.weekends?.averageTransactionValuePaise)})</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>Share of Total Spend:</span>
                      <span className="font-mono">{weekdayData.weekends?.sharePercentage}%</span>
                    </div>
                  </div>
                </div>

                {/* Variance / Multiplier Card */}
                <div className="ss-card-subtle" style={{ borderLeft: '3px solid #10b981' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)' }}>Daily Spend Variance</span>
                    <Badge variant="income" size="xs">Multiplier</Badge>
                  </div>
                  <div className="font-mono" style={{ fontSize: 24, fontWeight: 700, color: 'var(--text-primary)' }}>
                    {weekdayData.comparison?.ratio}×
                  </div>
                  <div style={{ marginTop: 8, fontSize: 12, color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>Spend Delta:</span>
                      <strong className="font-mono">
                        {weekdayData.comparison?.differencePercentage > 0 ? `+${weekdayData.comparison?.differencePercentage}%` : `${weekdayData.comparison?.differencePercentage}%`}
                      </strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>Higher Outlay Type:</span>
                      <span style={{ textTransform: 'capitalize', fontWeight: 600 }}>{weekdayData.comparison?.higherDayType}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>Calculation Basis:</span>
                      <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Calendar Days Count</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Day of Week Chart */}
              <div style={{ marginTop: 12 }}>
                <h3 style={{ fontSize: 13, fontWeight: 600, marginBottom: 8, color: 'var(--text-secondary)' }}>
                  Expenditure Breakdown by Individual Day of Week (Monday – Sunday)
                </h3>
                <div className="ss-chart-container" style={{ height: 260 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={weekdayData.byDayOfWeek} margin={{ top: 10, right: 10, left: 10, bottom: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border-hairline)" vertical={false} />
                      <XAxis dataKey="shortDay" stroke="var(--text-secondary)" fontSize={12} tickLine={false} />
                      <YAxis
                        stroke="var(--text-secondary)"
                        fontSize={11}
                        tickFormatter={(v) => `₹${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`}
                        tickLine={false}
                      />
                      <Tooltip
                        cursor={{ fill: 'var(--bg-surface-subtle)' }}
                        content={({ active, payload }) => {
                          if (active && payload && payload.length) {
                            const d = payload[0].payload;
                            return (
                              <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', borderRadius: 8, padding: '10px 14px', boxShadow: 'var(--shadow-dialog)', fontSize: 12 }}>
                                <div style={{ fontWeight: 700, marginBottom: 4 }}>
                                  {d.day} {d.isWeekend ? '(Weekend)' : '(Weekday)'}
                                </div>
                                <div>Total Spent: <strong>{formatPaiseToINR(d.totalAmountPaise)}</strong></div>
                                <div>Occurrences in Range: <strong>{d.calendarDaysCount} days</strong></div>
                                <div>Daily Average: <strong>{formatPaiseToINR(d.dailyAveragePaise)}/day</strong></div>
                                <div>Transactions: <strong>{d.transactionCount} (ATV: {formatPaiseToINR(d.averageTransactionValuePaise)})</strong></div>
                              </div>
                            );
                          }
                          return null;
                        }}
                      />
                      <Bar dataKey={(d) => d.totalAmountPaise / 100} radius={[4, 4, 0, 0]}>
                        {weekdayData.byDayOfWeek.map((entry, index) => (
                          <Cell
                            key={`cell-${index}`}
                            fill={entry.isWeekend ? '#f59e0b' : '#3b82f6'}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div style={{ display: 'flex', justifyContent: 'center', gap: 16, marginTop: 4, fontSize: 11, color: 'var(--text-muted)' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ width: 10, height: 10, borderRadius: 2, background: '#3b82f6' }} /> Weekday (Mon–Fri)
                  </span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ width: 10, height: 10, borderRadius: 2, background: '#f59e0b' }} /> Weekend (Sat–Sun)
                  </span>
                </div>
              </div>

              {/* Analytical Insight */}
              <div className="ss-insight-card" style={{ marginTop: 18 }}>
                <UiIcon name="lightbulb" size={20} />
                <div>
                  <strong>Analytical Finding:</strong> {weekdayData.insight}
                </div>
              </div>
            </section>
          )}

          {/* ========================================================================= */}
          {/* FEATURE B: DAILY SPENDING PATTERN AND CALENDAR HEATMAP */}
          {/* ========================================================================= */}
          {(activeTab === 'all' || activeTab === 'calendar') && calendarData && (
            <section className="ss-card" id="calendar-section">
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 16 }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <UiIcon name="calendar" size={20} />
                    <h2 style={{ fontSize: 18, fontWeight: 700, margin: 0 }}>Feature B: Daily Spending Calendar Heatmap</h2>
                  </div>
                  <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: '4px 0 0' }}>
                    Visualizing expenditure density across every calendar day of the month with leap-year and zero-spend tracking.
                  </p>
                </div>

                {/* Calendar Navigation Controls */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <button type="button" className="ss-btn ss-btn-secondary ss-btn-sm" onClick={handlePrevCalMonth}>
                    ← Prev
                  </button>

                  <select
                    className="ss-select"
                    style={{ width: 'auto', padding: '4px 8px', fontSize: 12 }}
                    value={calMonth}
                    onChange={(e) => setCalMonth(parseInt(e.target.value, 10))}
                  >
                    {MONTH_NAMES.map((name, idx) => (
                      <option key={name} value={idx + 1}>{name}</option>
                    ))}
                  </select>

                  <select
                    className="ss-select"
                    style={{ width: 'auto', padding: '4px 8px', fontSize: 12 }}
                    value={calYear}
                    onChange={(e) => setCalYear(parseInt(e.target.value, 10))}
                  >
                    {calendarData.navigation?.availableYears?.map((y) => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>

                  <button type="button" className="ss-btn ss-btn-secondary ss-btn-sm" onClick={handleNextCalMonth}>
                    Next →
                  </button>

                  <button type="button" className="ss-btn ss-btn-subtle ss-btn-sm" onClick={handleResetCalCurrent}>
                    Current
                  </button>
                </div>
              </div>

              {/* Month Statistics 4-up */}
              <div className="ss-grid-4" style={{ gap: 12, marginBottom: 18 }}>
                <div className="ss-card-subtle">
                  <span style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 600 }}>Month Expenditure</span>
                  <div className="font-mono" style={{ fontSize: 18, fontWeight: 700, marginTop: 4 }}>
                    {formatPaiseToINR(calendarData.stats?.monthTotalPaise)}
                  </div>
                  <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>{calendarData.selectedMonth?.monthName} {calendarData.selectedMonth?.year}</span>
                </div>

                <div className="ss-card-subtle">
                  <span style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 600 }}>Daily Average Spend</span>
                  <div className="font-mono" style={{ fontSize: 18, fontWeight: 700, marginTop: 4 }}>
                    {formatPaiseToINR(calendarData.stats?.monthDailyAveragePaise)}/day
                  </div>
                  <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>Over {calendarData.selectedMonth?.daysInMonth} calendar days</span>
                </div>

                <div className="ss-card-subtle">
                  <span style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 600 }}>Highest Spending Day</span>
                  <div className="font-mono" style={{ fontSize: 18, fontWeight: 700, marginTop: 4, color: 'var(--expense-fg)' }}>
                    {calendarData.stats?.highestSpendingDay ? formatPaiseToINR(calendarData.stats.highestSpendingDay.amountPaise) : '₹0.00'}
                  </div>
                  <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                    {calendarData.stats?.highestSpendingDay ? `${calendarData.stats.highestSpendingDay.date} (${calendarData.stats.highestSpendingDay.dayOfWeek})` : 'No spend'}
                  </span>
                </div>

                <div className="ss-card-subtle">
                  <span style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 600 }}>Active vs Zero Days</span>
                  <div className="font-mono" style={{ fontSize: 18, fontWeight: 700, marginTop: 4 }}>
                    {calendarData.stats?.activeSpendingDaysCount} / {calendarData.stats?.zeroSpendingDaysCount}
                  </div>
                  <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>Active spend vs Zero-spend</span>
                </div>
              </div>

              {/* Calendar Grid */}
              <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)', borderRadius: 10, padding: 14 }}>
                {/* Day Header Row */}
                <div className="ss-heatmap-grid" style={{ marginBottom: 6 }}>
                  {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                    <div key={d} className="ss-heatmap-header-cell">{d}</div>
                  ))}
                </div>

                {/* Day Cells Grid */}
                <div className="ss-heatmap-grid">
                  {/* Empty cells for weekday alignment at start of month */}
                  {Array.from({ length: calendarData.calendarGrid?.firstDayOfWeekIndex || 0 }).map((_, i) => (
                    <div key={`pad-${i}`} className="ss-heatmap-cell empty-pad" />
                  ))}

                  {/* Calendar Days */}
                  {calendarData.calendarGrid?.days?.map((day) => (
                    <div
                      key={day.date}
                      className={`ss-heatmap-cell ss-heatmap-cell-${day.intensityLevel}`}
                      onMouseEnter={() => setHoveredDay(day)}
                      onMouseLeave={() => setHoveredDay(null)}
                      title={`${day.date} (${day.dayOfWeek}): ${formatPaiseToINR(day.amountPaise)} (${day.transactionCount} txs)`}
                    >
                      <div className="ss-heatmap-date">{day.dayOfMonth}</div>
                      <div className="ss-heatmap-amt">
                        {day.amountPaise > 0 ? (
                          day.amountPaise >= 100000 ? `₹${(day.amountPaise / 100000).toFixed(1)}k` : `₹${Math.round(day.amountPaise / 100)}`
                        ) : (
                          <span style={{ opacity: 0.35 }}>—</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Legend & Hover Status */}
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', marginTop: 14, paddingTop: 10, borderTop: '1px solid var(--border-hairline)', fontSize: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text-secondary)' }}>
                    <span>Spending Intensity:</span>
                    <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Less</span>
                    <span className="ss-heatmap-cell ss-heatmap-cell-0" style={{ width: 14, height: 14, padding: 0 }} />
                    <span className="ss-heatmap-cell ss-heatmap-cell-1" style={{ width: 14, height: 14, padding: 0 }} />
                    <span className="ss-heatmap-cell ss-heatmap-cell-2" style={{ width: 14, height: 14, padding: 0 }} />
                    <span className="ss-heatmap-cell ss-heatmap-cell-3" style={{ width: 14, height: 14, padding: 0 }} />
                    <span className="ss-heatmap-cell ss-heatmap-cell-4" style={{ width: 14, height: 14, padding: 0 }} />
                    <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>More</span>
                  </div>

                  <div style={{ minHeight: 20, color: 'var(--text-secondary)' }}>
                    {hoveredDay ? (
                      <span>
                        <strong>{formatDateHuman(hoveredDay.date)} ({hoveredDay.dayOfWeek}):</strong>{' '}
                        <span className="font-mono" style={{ fontWeight: 700 }}>{formatPaiseToINR(hoveredDay.amountPaise)}</span> across {hoveredDay.transactionCount} transaction(s)
                      </span>
                    ) : (
                      <span style={{ color: 'var(--text-muted)' }}>Hover over any day to inspect exact expenditure</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Analytical Insight */}
              <div className="ss-insight-card" style={{ marginTop: 16 }}>
                <UiIcon name="lightbulb" size={20} />
                <div>
                  <strong>Calendar Insight:</strong> {calendarData.insight}
                </div>
              </div>
            </section>
          )}

          {/* ========================================================================= */}
          {/* FEATURE C: SPENDING BY TIME PERIOD */}
          {/* ========================================================================= */}
          {(activeTab === 'all' || activeTab === 'time') && timePeriodData && (
            <section className="ss-card" id="time-section">
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 16 }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <UiIcon name="clock" size={20} />
                    <h2 style={{ fontSize: 18, fontWeight: 700, margin: 0 }}>Feature C: Spending by Time Period</h2>
                  </div>
                  <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: '4px 0 0' }}>
                    Classifying expenses across Morning, Afternoon, Evening, and Night based on actual transaction timestamps.
                  </p>
                </div>
                {timePeriodData.highestPeriod && (
                  <Badge variant="luxury">
                    Peak Spend: {timePeriodData.highestPeriod.label} ({timePeriodData.highestPeriod.sharePercentage}%)
                  </Badge>
                )}
              </div>

              {/* Notice regarding historical date-only transactions */}
              {timePeriodData.coverage?.unclassifiedCount > 0 && (
                <div style={{ padding: '12px 16px', borderRadius: 8, background: 'var(--bg-surface-subtle)', border: '1px solid var(--border-subtle)', marginBottom: 16, fontSize: 12, display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                  <UiIcon name="info" size={16} />
                  <div>
                    <strong>Data Integrity Notice:</strong> {timePeriodData.coverage.unclassifiedCount} of {timePeriodData.coverage.totalExpenseCount} transactions in this range ({formatPaiseToINR(timePeriodData.coverage.unclassifiedAmountPaise)}) were logged without specific hour timestamps (date-only entries / statement imports).
                    <div style={{ marginTop: 4, color: 'var(--text-secondary)' }}>
                      To maintain statistical honesty, SpendSense <strong>does not fabricate timestamps or default them to midnight</strong>. You can now use the optional <strong>Time selector</strong> in <em>Quick Add</em> to log hour-level timestamps for future expenses.
                    </div>
                  </div>
                </div>
              )}

              {/* 4 Time Period Cards */}
              <div className="ss-grid-4" style={{ gap: 12, marginBottom: 18 }}>
                {timePeriodData.periods.map((p) => {
                  const isPeak = timePeriodData.highestPeriod?.id === p.id && p.amountPaise > 0;
                  return (
                    <div
                      key={p.id}
                      className="ss-card-subtle"
                      style={{
                        borderTop: isPeak ? '3px solid #8b5cf6' : '3px solid var(--border-subtle)',
                        background: isPeak ? 'var(--bg-surface)' : 'var(--bg-surface-subtle)',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                        <span style={{ fontSize: 13, fontWeight: 700 }}>{p.icon} {p.label}</span>
                        {isPeak && <Badge variant="luxury" size="xs">Peak Window</Badge>}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 8 }}>{p.timeRange}</div>

                      <div className="font-mono" style={{ fontSize: 20, fontWeight: 700 }}>
                        {formatPaiseToINR(p.amountPaise)}
                      </div>

                      <div style={{ marginTop: 8, fontSize: 11, color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: 3 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span>Contribution:</span>
                          <strong className="font-mono">{p.sharePercentage}%</strong>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span>Transactions:</span>
                          <span className="font-mono">{p.transactionCount} txs</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span>ATV:</span>
                          <span className="font-mono">{formatPaiseToINR(p.averageTransactionValuePaise)}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Recharts Bar and Pie Visualization */}
              {timePeriodData.coverage?.hasReliableTimestamps ? (
                <div className="ss-grid-2" style={{ gap: 16 }}>
                  {/* Bar Chart */}
                  <div className="ss-card-subtle" style={{ padding: 14 }}>
                    <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 10 }}>Total Spend by Time Window (₹)</div>
                    <div style={{ height: 220 }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={timePeriodData.periods} margin={{ top: 10, right: 10, left: 10, bottom: 20 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="var(--border-hairline)" vertical={false} />
                          <XAxis dataKey="label" stroke="var(--text-secondary)" fontSize={12} tickLine={false} />
                          <YAxis stroke="var(--text-secondary)" fontSize={11} tickFormatter={(v) => `₹${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`} tickLine={false} />
                          <Tooltip
                            content={({ active, payload }) => {
                              if (active && payload && payload.length) {
                                const d = payload[0].payload;
                                return (
                                  <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', borderRadius: 8, padding: '8px 12px', fontSize: 12 }}>
                                    <div style={{ fontWeight: 700 }}>{d.icon} {d.label} ({d.timeRange})</div>
                                    <div>Spend: <strong>{formatPaiseToINR(d.amountPaise)}</strong> ({d.sharePercentage}%)</div>
                                    <div>Transactions: <strong>{d.transactionCount}</strong></div>
                                    <div>ATV: <strong>{formatPaiseToINR(d.averageTransactionValuePaise)}</strong></div>
                                  </div>
                                );
                              }
                              return null;
                            }}
                          />
                          <Bar dataKey={(d) => d.amountPaise / 100} fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* Donut Chart */}
                  <div className="ss-card-subtle" style={{ padding: 14 }}>
                    <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 10 }}>Contribution Share (%)</div>
                    <div style={{ height: 220 }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={timePeriodData.periods.filter((p) => p.amountPaise > 0)}
                            dataKey="amountPaise"
                            nameKey="label"
                            cx="50%"
                            cy="50%"
                            innerRadius={50}
                            outerRadius={80}
                            paddingAngle={3}
                          >
                            {['#38bdf8', '#fbbf24', '#f97316', '#818cf8'].map((color, i) => (
                              <Cell key={`cell-${i}`} fill={color} />
                            ))}
                          </Pie>
                          <Tooltip
                            formatter={(v, name, item) => [formatPaiseToINR(v), `${item.payload.label} (${item.payload.sharePercentage}%)`]}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>
              ) : (
                <div style={{ padding: '24px', textAlign: 'center', background: 'var(--bg-surface-subtle)', borderRadius: 8 }}>
                  <UiIcon name="hourglass" size={24} style={{ marginBottom: 6, color: 'var(--text-secondary)' }} />
                  <div style={{ fontSize: 13, fontWeight: 600 }}>No Timestamps Available for Charting in This Range</div>
                  <p style={{ fontSize: 12, color: 'var(--text-muted)', maxWidth: 460, margin: '6px auto 14px' }}>
                    All expense transactions in this range are date-only. When you record expenses with the new optional Time field in Quick Add, the time distribution chart will automatically populate!
                  </p>
                </div>
              )}

              {/* Analytical Insight */}
              <div className="ss-insight-card" style={{ marginTop: 16 }}>
                <UiIcon name="lightbulb" size={20} />
                <div>
                  <strong>Time-of-Day Insight:</strong> {timePeriodData.insight}
                </div>
              </div>
            </section>
          )}

          {/* ========================================================================= */}
          {/* FEATURE D: AVERAGE TRANSACTION VALUE (ATV) */}
          {/* ========================================================================= */}
          {(activeTab === 'all' || activeTab === 'atv') && atvData && (
            <section className="ss-card" id="atv-section">
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 16 }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <UiIcon name="target" size={20} />
                    <h2 style={{ fontSize: 18, fontWeight: 700, margin: 0 }}>Feature D: Average Transaction Value (ATV)</h2>
                  </div>
                  <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: '4px 0 0' }}>
                    Formula: Total Expense Amount / Number of Expense Transactions. Tracks ticket size drift and category outliers.
                  </p>
                </div>

                {atvData.comparison?.atvChangePercentage !== undefined && atvData.comparison?.previousPeriod && (
                  <Badge variant={atvData.comparison.atvTrend === 'up' ? 'warning' : 'income'}>
                    {atvData.comparison.atvTrend === 'up' ? '↑' : '↓'} {Math.abs(atvData.comparison.atvChangePercentage)}% vs Previous Period
                  </Badge>
                )}
              </div>

              {/* Headline ATV Metric Cards */}
              <div className="ss-grid-3" style={{ gap: 14, marginBottom: 18 }}>
                <div className="ss-card-subtle" style={{ borderLeft: '3px solid var(--expense-dot)' }}>
                  <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)' }}>Overall Average Ticket Size</div>
                  <div className="font-mono" style={{ fontSize: 28, fontWeight: 700, marginTop: 4 }}>
                    {formatPaiseToINR(atvData.overall?.atvPaise)}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
                    {atvData.overall?.transactionCount} expense transactions
                  </div>
                </div>

                <div className="ss-card-subtle" style={{ borderLeft: '3px solid var(--border-strong)' }}>
                  <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)' }}>Total Expenditure</div>
                  <div className="font-mono" style={{ fontSize: 24, fontWeight: 700, marginTop: 4 }}>
                    {formatPaiseToINR(atvData.overall?.totalExpenditurePaise)}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
                    Formula: {formatPaiseToINR(atvData.overall?.totalExpenditurePaise)} ÷ {atvData.overall?.transactionCount} txs
                  </div>
                </div>

                <div className="ss-card-subtle" style={{ borderLeft: '3px solid #6366f1' }}>
                  <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)' }}>Previous Period Benchmark</div>
                  <div className="font-mono" style={{ fontSize: 24, fontWeight: 700, marginTop: 4 }}>
                    {atvData.comparison?.previousPeriod ? formatPaiseToINR(atvData.comparison.previousPeriod.atvPaise) : 'N/A'}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
                    {atvData.comparison?.previousPeriod
                      ? `${atvData.comparison.previousPeriod.transactionCount} txs (${atvData.comparison.previousPeriod.startDate} to ${atvData.comparison.previousPeriod.endDate})`
                      : 'Select a bounded date range to compare'}
                  </div>
                </div>
              </div>

              {/* Category ATV Breakdown & Monthly Trend */}
              <div className="ss-grid-2" style={{ gap: 16 }}>
                {/* Category ATV Horizontal Bars / Table */}
                <div className="ss-card-subtle" style={{ padding: 14 }}>
                  <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 12, display: 'flex', justifyContent: 'space-between' }}>
                    <span>ATV by Category</span>
                    <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 400 }}>Sorted by Total Spend</span>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 320, overflowY: 'auto' }}>
                    {atvData.byCategory?.map((cat) => (
                      <div
                        key={cat.categoryId}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '8px 10px',
                          borderRadius: 8,
                          background: 'var(--bg-surface)',
                          border: '1px solid var(--border-hairline)',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                          <CategoryIcon value={cat.categoryIcon} size={18} />
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontSize: 12, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {cat.categoryName}
                            </div>
                            <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                              {cat.count} txs · {formatPaiseToINR(cat.totalAmountPaise)} ({cat.sharePercentage}%)
                            </div>
                          </div>
                        </div>

                        <div style={{ textAlign: 'right', flexShrink: 0 }}>
                          <div className="font-mono" style={{ fontSize: 13, fontWeight: 700 }}>
                            {formatPaiseToINR(cat.atvPaise)}
                          </div>
                          {cat.isUnusuallyHigh && (
                            <Badge variant="warning" size="xs">High ATV</Badge>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Monthly Trend Chart */}
                <div className="ss-card-subtle" style={{ padding: 14 }}>
                  <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 12 }}>
                    Monthly ATV Progression Trend
                  </div>
                  <div style={{ height: 260 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={atvData.monthlyTrend} margin={{ top: 10, right: 10, left: 10, bottom: 20 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--border-hairline)" vertical={false} />
                        <XAxis dataKey="monthLabel" stroke="var(--text-secondary)" fontSize={11} tickLine={false} />
                        <YAxis stroke="var(--text-secondary)" fontSize={11} tickFormatter={(v) => `₹${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`} tickLine={false} />
                        <Tooltip
                          content={({ active, payload }) => {
                            if (active && payload && payload.length) {
                              const d = payload[0].payload;
                              return (
                                <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', borderRadius: 8, padding: '8px 12px', fontSize: 12 }}>
                                  <div style={{ fontWeight: 700 }}>{d.monthLabel}</div>
                                  <div>Average Ticket (ATV): <strong>{formatPaiseToINR(d.atvPaise)}</strong></div>
                                  <div>Total Spend: <strong>{formatPaiseToINR(d.totalAmountPaise)}</strong></div>
                                  <div>Transactions: <strong>{d.transactionCount} txs</strong></div>
                                </div>
                              );
                            }
                            return null;
                          }}
                        />
                        <Line
                          type="monotone"
                          dataKey={(d) => d.atvPaise / 100}
                          stroke="#6366f1"
                          strokeWidth={2.5}
                          dot={{ fill: '#6366f1', r: 4 }}
                          activeDot={{ r: 6 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Anomaly Detection List */}
              {atvData.anomalies?.length > 0 && (
                <div style={{ marginTop: 16 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 8 }}>
                    <UiIcon name="alertTriangle" size={16} /> High-Ticket Outliers (Transactions ≥ 2.0× overall ATV):
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 10 }}>
                    {atvData.anomalies.map((a) => (
                      <div
                        key={a.id}
                        style={{
                          padding: '10px 12px',
                          borderRadius: 8,
                          background: 'var(--bg-surface)',
                          border: '1px solid var(--border-hairline)',
                          fontSize: 12,
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 6 }}><CategoryIcon value={a.categoryIcon} size={16} /> {a.description}</span>
                          <span className="font-mono" style={{ fontWeight: 700, color: 'var(--expense-fg)' }}>
                            {formatPaiseToINR(a.amountPaise)}
                          </span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4, fontSize: 11, color: 'var(--text-muted)' }}>
                          <span>{formatDateHuman(a.transactionDate)}</span>
                          <span className="font-mono" style={{ color: '#ea580c', fontWeight: 600 }}>{a.factorOfAtv}× average</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Analytical Insight */}
              <div className="ss-insight-card" style={{ marginTop: 16 }}>
                <UiIcon name="lightbulb" size={20} />
                <div>
                  <strong>ATV Insight:</strong> {atvData.insight}
                </div>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
