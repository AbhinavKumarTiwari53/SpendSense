import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import Modal from './Modal';
import { toInputDate } from '../utils/format';

export function QuickAddModal({ isOpen, onClose, onSuccess, initialTx = null }) {
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({
    type: initialTx?.type || 'expense',
    amountRupees: initialTx?.amountPaise ? (initialTx.amountPaise / 100).toFixed(2) : '',
    categoryId: initialTx?.categoryId?._id || initialTx?.categoryId || '',
    transactionDate: toInputDate(initialTx?.transactionDate),
    time: initialTx?.time || (initialTx?.hasTime && initialTx?.transactionDate ? new Date(initialTx.transactionDate).toTimeString().slice(0, 5) : ''),
    paymentMethod: initialTx?.paymentMethod || 'upi',
    necessity: initialTx?.necessity || 'essential',
    description: initialTx?.description || '',
    notes: initialTx?.notes || '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    api.get('/categories').then(({ data }) => {
      setCategories(data);
      if (!form.categoryId) {
        const first = data.find((c) => c.type === form.type);
        if (first) setForm((f) => ({ ...f, categoryId: first._id }));
      }
    });
  }, [isOpen]);

  if (!isOpen) return null;

  const filteredCats = categories.filter((c) => c.type === form.type);

  const handleTypeChange = (type) => {
    const first = categories.find((c) => c.type === type);
    setForm((f) => ({
      ...f,
      type,
      categoryId: first?._id || '',
      necessity: type === 'income' ? '' : f.necessity || 'essential',
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const rupees = parseFloat(form.amountRupees);
    if (!rupees || rupees <= 0) {
      setError('Please enter a valid positive amount.');
      return;
    }
    if (!form.categoryId) {
      setError('Please select a category.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        amountPaise: Math.round(rupees * 100),
        type: form.type,
        categoryId: form.categoryId,
        transactionDate: form.transactionDate,
        time: form.time ? form.time : undefined,
        hasTime: Boolean(form.time),
        paymentMethod: form.paymentMethod,
        necessity: form.type === 'expense' ? form.necessity || null : null,
        description: form.description,
        notes: form.notes,
      };
      if (initialTx?._id) {
        await api.patch(`/transactions/${initialTx._id}`, payload);
      } else {
        await api.post('/transactions', payload);
      }
      onSuccess();
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save transaction.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title={initialTx ? 'Edit Transaction' : 'Quick Add Transaction'} onClose={onClose}>
      {error && <div className="ss-alert-error">{error}</div>}
      <form onSubmit={handleSubmit}>
        {/* Type Toggle */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 16, padding: 4, background: 'var(--bg-surface-subtle)', borderRadius: 8, border: '1px solid var(--border-hairline)' }}>
          {['expense', 'income'].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => handleTypeChange(t)}
              style={{
                padding: '7px 12px',
                borderRadius: 6,
                border: 'none',
                fontSize: 13,
                fontWeight: 600,
                cursor: 'pointer',
                background: form.type === t ? 'var(--bg-surface)' : 'transparent',
                color: form.type === t ? (t === 'income' ? 'var(--income-fg)' : 'var(--expense-fg)') : 'var(--text-secondary)',
                boxShadow: form.type === t ? 'var(--shadow-xs)' : 'none',
              }}
            >
              {t === 'expense' ? 'Expense (Money Out)' : 'Income (Money In)'}
            </button>
          ))}
        </div>

        <div className="ss-grid-3" style={{ gap: 12 }}>
          <div className="ss-form-group">
            <label className="ss-label">Amount (₹)</label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              className="ss-input font-mono"
              placeholder="0.00"
              value={form.amountRupees}
              onChange={(e) => setForm((f) => ({ ...f, amountRupees: e.target.value }))}
              required
              autoFocus
            />
          </div>
          <div className="ss-form-group">
            <label className="ss-label">Date</label>
            <input
              type="date"
              aria-label="Transaction date"
              className="ss-input"
              style={{ position: 'relative', cursor: 'pointer', pointerEvents: 'auto' }}
              value={form.transactionDate}
              onChange={(e) => setForm((f) => ({ ...f, transactionDate: e.target.value }))}
              required
            />
          </div>
          <div className="ss-form-group">
            <label className="ss-label" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>Time</span>
              <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>Optional</span>
            </label>
            <input
              type="time"
              aria-label="Transaction time"
              className="ss-input"
              style={{ position: 'relative', cursor: 'pointer', pointerEvents: 'auto' }}
              value={form.time}
              onChange={(e) => setForm((f) => ({ ...f, time: e.target.value }))}
              title="Specify transaction time for spending time-of-day analytics"
            />
          </div>
        </div>

        <div className="ss-form-group">
          <label className="ss-label">Category</label>
          <select
            className="ss-select"
            value={form.categoryId}
            onChange={(e) => setForm((f) => ({ ...f, categoryId: e.target.value }))}
            required
          >
            <option value="">Select category…</option>
            {filteredCats.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="ss-form-group">
          <label className="ss-label">Description / Merchant</label>
          <input
            className="ss-input"
            placeholder="e.g., Swiggy Lunch, Metro Card, Monthly Salary"
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
          />
        </div>

        <div className="ss-grid-2" style={{ gap: 12 }}>
          <div className="ss-form-group">
            <label className="ss-label">Payment Method</label>
            <select
              className="ss-select"
              value={form.paymentMethod}
              onChange={(e) => setForm((f) => ({ ...f, paymentMethod: e.target.value }))}
            >
              <option value="upi">UPI</option>
              <option value="online">Online / Card / NetBanking</option>
              <option value="cash">Cash</option>
            </select>
          </div>
          {form.type === 'expense' && (
            <div className="ss-form-group">
              <label className="ss-label">Necessity Tier</label>
              <select
                className="ss-select"
                value={form.necessity}
                onChange={(e) => setForm((f) => ({ ...f, necessity: e.target.value }))}
              >
                <option value="essential">Essential</option>
                <option value="optional">Optional</option>
                <option value="luxury">Luxury</option>
                <option value="">Unclassified</option>
              </select>
            </div>
          )}
        </div>

        <div className="ss-form-group">
          <label className="ss-label">Notes (Optional)</label>
          <input
            className="ss-input"
            placeholder="Any additional context…"
            value={form.notes}
            onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 18 }}>
          <button type="button" className="ss-btn ss-btn-secondary" onClick={onClose}>Cancel</button>
          <button type="submit" className="ss-btn ss-btn-primary" disabled={saving}>
            {saving ? 'Saving…' : initialTx ? 'Update Transaction' : 'Save Transaction'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
