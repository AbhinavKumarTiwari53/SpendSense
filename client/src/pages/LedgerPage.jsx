import React, { useState, useEffect, useCallback } from 'react';
import api from '../api/axios';
import { formatPaiseToINR, formatDateHuman, resolveDateRangePreset } from '../utils/format';
import { Badge } from '../components/Badge';
import { QuickAddModal } from '../components/QuickAddModal';
import { CategoryIcon, UiIcon } from '../components/UiIcon';

const DATE_PRESETS = [
  { id: 'this_month', label: 'This Month' },
  { id: 'last_month', label: 'Last Month' },
  { id: 'last_30_days', label: 'Last 30 Days' },
  { id: 'this_year', label: 'This Year' },
  { id: 'lifetime', label: 'All Time' },
  { id: 'custom', label: 'Custom' },
];

export default function LedgerPage({ initialFilter, refreshTrigger, onOpenQuickAdd, onOpenImport, onMutated }) {
  const [preset, setPreset] = useState(initialFilter?.startDate ? 'custom' : 'this_month');
  const [filters, setFilters] = useState(() => {
    const def = resolveDateRangePreset('this_month');
    return {
      startDate: initialFilter?.startDate ?? def.startDate,
      endDate: initialFilter?.endDate ?? def.endDate,
      type: initialFilter?.type || '',
      categoryId: initialFilter?.categoryId || '',
      necessity: initialFilter?.necessity || '',
      paymentMethod: initialFilter?.paymentMethod || '',
      search: '',
    };
  });

  const [categories, setCategories] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [editingTx, setEditingTx] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    if (initialFilter) {
      setPreset(initialFilter.startDate || initialFilter.endDate ? 'custom' : 'lifetime');
      setFilters((f) => ({
        ...f,
        startDate: initialFilter.startDate ?? '',
        endDate: initialFilter.endDate ?? '',
        type: initialFilter.type || '',
        categoryId: initialFilter.categoryId || '',
        necessity: initialFilter.necessity || '',
        paymentMethod: initialFilter.paymentMethod || '',
      }));
      setPage(1);
    }
  }, [initialFilter]);

  useEffect(() => {
    api.get('/categories').then(({ data }) => setCategories(data)).catch(() => {});
  }, []);

  const loadTransactions = useCallback(async (pageNum = 1, append = false) => {
    setLoading(true);
    try {
      const params = { page: pageNum, limit: 100 };
      Object.entries(filters).forEach(([k, v]) => {
        if (v) params[k] = v;
      });
      const { data } = await api.get('/transactions', { params });
      setTransactions((prev) => (append ? [...prev, ...data.transactions] : data.transactions));
      setTotal(data.total);
      setPage(data.page);
      setPages(data.pages || 1);
    } catch (err) {
      console.error('Failed to load ledger:', err);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadTransactions(1, false);
  }, [loadTransactions, refreshTrigger]);

  const handlePreset = (id) => {
    setPreset(id);
    if (id !== 'custom') {
      const range = resolveDateRangePreset(id);
      setFilters((f) => ({ ...f, startDate: range.startDate, endDate: range.endDate }));
    }
  };

  const handleClearFilters = () => {
    const def = resolveDateRangePreset('this_month');
    setPreset('this_month');
    setFilters({
      startDate: def.startDate,
      endDate: def.endDate,
      type: '',
      categoryId: '',
      necessity: '',
      paymentMethod: '',
      search: '',
    });
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/transactions/${id}`);
      setDeletingId(null);
      loadTransactions(1, false);
      if (onMutated) onMutated();
    } catch (err) {
      console.error('Delete failed:', err);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Header */}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700, letterSpacing: '-0.02em' }}>Transaction Ledger</h1>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
            {total} matching {total === 1 ? 'entry' : 'entries'}
          </p>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <button type="button" className="ss-btn ss-btn-secondary" onClick={onOpenImport}>
            <><UiIcon name="fileText" /> Import Bank Statement</>
          </button>
          <button type="button" className="ss-btn ss-btn-primary" onClick={onOpenQuickAdd}>
            + Quick Add
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <section className="ss-card" style={{ padding: 16 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 12 }}>
          <div className="ss-pills">
            {DATE_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`ss-pill ${preset === p.id ? 'active' : ''}`}
                onClick={() => handlePreset(p.id)}
              >
                {p.label}
              </button>
            ))}
          </div>
          <button type="button" className="ss-btn ss-btn-subtle ss-btn-sm" onClick={handleClearFilters}>
            Reset Filters
          </button>
        </div>

        {preset === 'custom' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
            <input
              type="date"
              className="ss-input"
              style={{ width: 'auto' }}
              value={filters.startDate}
              onChange={(e) => setFilters((f) => ({ ...f, startDate: e.target.value }))}
            />
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>to</span>
            <input
              type="date"
              className="ss-input"
              style={{ width: 'auto' }}
              value={filters.endDate}
              onChange={(e) => setFilters((f) => ({ ...f, endDate: e.target.value }))}
            />
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10 }}>
          <input
            className="ss-input"
            placeholder="Search description or notes…"
            value={filters.search}
            onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
          />
          <select
            className="ss-select"
            value={filters.type}
            onChange={(e) => setFilters((f) => ({ ...f, type: e.target.value }))}
          >
            <option value="">All Types</option>
            <option value="expense">Expense</option>
            <option value="income">Income</option>
          </select>
          <select
            className="ss-select"
            value={filters.categoryId}
            onChange={(e) => setFilters((f) => ({ ...f, categoryId: e.target.value }))}
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </select>
          <select
            className="ss-select"
            value={filters.necessity}
            onChange={(e) => setFilters((f) => ({ ...f, necessity: e.target.value }))}
          >
            <option value="">All Necessities</option>
            <option value="essential">Essential</option>
            <option value="optional">Optional</option>
            <option value="luxury">Luxury</option>
          </select>
          <select
            className="ss-select"
            value={filters.paymentMethod}
            onChange={(e) => setFilters((f) => ({ ...f, paymentMethod: e.target.value }))}
          >
            <option value="">All Payment Methods</option>
            <option value="upi">UPI</option>
            <option value="online">Online / Card</option>
            <option value="cash">Cash</option>
          </select>
        </div>
      </section>

      {/* Transaction List */}
      <section className="ss-card" style={{ padding: '8px 20px' }}>
        {loading && transactions.length === 0 ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '48px 0' }}>
            <div className="ss-spinner" />
          </div>
        ) : transactions.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '48px 16px' }}>
            <UiIcon name="search" size={32} style={{ marginBottom: 8, color: 'var(--text-secondary)' }} />
            <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 4 }}>No transactions found</div>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 16 }}>
              Try adjusting your date range or filters, or add a new entry.
            </p>
            <button type="button" className="ss-btn ss-btn-primary ss-btn-sm" onClick={onOpenQuickAdd}>
              + Quick Add
            </button>
          </div>
        ) : (
          <div className="ss-divide-list">
            {transactions.map((tx) => (
              <div
                key={tx._id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  padding: '14px 0',
                }}
              >
                <div
                  onClick={() => setEditingTx(tx)}
                  style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0, flex: 1, cursor: 'pointer' }}
                >
                  <span
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 8,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      background: `${tx.categoryId?.color || '#64748b'}20`,
                      fontSize: 17,
                      flexShrink: 0,
                    }}
                  >
                    <CategoryIcon value={tx.categoryId?.icon} size={17} />
                  </span>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 14, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {tx.description || tx.categoryId?.name || 'Transaction'}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginTop: 3 }}>
                      <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        {formatDateHuman(tx.transactionDate)} · {tx.categoryId?.name || 'Uncategorized'}
                      </span>
                      {tx.paymentMethod && (
                        <Badge variant={tx.paymentMethod} size="xs">{tx.paymentMethod.toUpperCase()}</Badge>
                      )}
                      {tx.necessity && (
                        <Badge variant={tx.necessity} size="xs">{tx.necessity}</Badge>
                      )}
                      {tx.source === 'statement_import' && (
                        <Badge variant="neutral" size="xs">Imported</Badge>
                      )}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0 }}>
                  <div
                    className="font-mono"
                    style={{
                      fontSize: 14,
                      fontWeight: 700,
                      color: tx.type === 'income' ? 'var(--income-fg)' : 'var(--expense-fg)',
                    }}
                  >
                    {tx.type === 'income' ? '+' : '−'}
                    {formatPaiseToINR(tx.amountPaise)}
                  </div>
                  {deletingId === tx._id ? (
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button type="button" className="ss-btn ss-btn-danger ss-btn-sm" onClick={() => handleDelete(tx._id)}>
                        Confirm
                      </button>
                      <button type="button" className="ss-btn ss-btn-subtle ss-btn-sm" onClick={() => setDeletingId(null)}>
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button
                        type="button"
                        className="ss-btn ss-btn-subtle ss-btn-sm"
                        onClick={() => setEditingTx(tx)}
                        title="Edit"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="ss-btn ss-btn-subtle ss-btn-sm"
                        onClick={() => setDeletingId(tx._id)}
                        title="Delete"
                        style={{ color: 'var(--expense-fg)' }}
                      >
                        ✕
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {page < pages && (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '16px 0' }}>
            <button
              type="button"
              className="ss-btn ss-btn-secondary"
              disabled={loading}
              onClick={() => loadTransactions(page + 1, true)}
            >
              {loading ? 'Loading…' : `Load More (Page ${page} of ${pages})`}
            </button>
          </div>
        )}
      </section>

      {editingTx && (
        <QuickAddModal
          isOpen={Boolean(editingTx)}
          initialTx={editingTx}
          onClose={() => setEditingTx(null)}
          onSuccess={() => {
            loadTransactions(1, false);
            if (onMutated) onMutated();
          }}
        />
      )}
    </div>
  );
}
