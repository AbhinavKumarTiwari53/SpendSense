import React, { useState } from 'react';
import api from '../api/axios';
import Modal from './Modal';

export function BalanceAdjustModal({ isOpen, onClose, onSaved }) {
  const [account, setAccount] = useState('online');
  const [direction, setDirection] = useState('add');
  const [amountRupees, setAmountRupees] = useState('');
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const amt = parseFloat(amountRupees);
    if (!amt || amt <= 0) {
      setError('Enter a valid positive adjustment amount.');
      return;
    }
    const deltaPaise = (direction === 'add' ? 1 : -1) * Math.round(amt * 100);
    setSaving(true);
    try {
      const { data } = await api.post('/balances/adjustments', {
        account,
        deltaPaise,
        reason: reason || 'Manual balance reconciliation',
      });
      onSaved(data);
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to adjust balance.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title="Adjust Account Balance" onClose={onClose} maxWidth={440}>
      <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 16 }}>
        Reconcile your real-world Cash or Online balance without creating a ledger income/expense entry.
      </p>
      {error && <div className="ss-alert-error">{error}</div>}
      <form onSubmit={handleSubmit}>
        <div className="ss-grid-2" style={{ gap: 12 }}>
          <div className="ss-form-group">
            <label className="ss-label">Account</label>
            <select className="ss-select" value={account} onChange={(e) => setAccount(e.target.value)}>
              <option value="online">Online / Bank</option>
              <option value="cash">Cash in Hand</option>
            </select>
          </div>
          <div className="ss-form-group">
            <label className="ss-label">Adjustment</label>
            <select className="ss-select" value={direction} onChange={(e) => setDirection(e.target.value)}>
              <option value="add">+ Add funds</option>
              <option value="sub">− Subtract funds</option>
            </select>
          </div>
        </div>
        <div className="ss-form-group">
          <label className="ss-label">Amount (₹)</label>
          <input
            type="number"
            step="0.01"
            min="0.01"
            className="ss-input font-mono"
            placeholder="0.00"
            value={amountRupees}
            onChange={(e) => setAmountRupees(e.target.value)}
            required
            autoFocus
          />
        </div>
        <div className="ss-form-group">
          <label className="ss-label">Reason</label>
          <input
            className="ss-input"
            placeholder="e.g., Bank interest, Rounding reconciliation"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 18 }}>
          <button type="button" className="ss-btn ss-btn-secondary" onClick={onClose}>Cancel</button>
          <button type="submit" className="ss-btn ss-btn-primary" disabled={saving}>
            {saving ? 'Applying…' : 'Apply Adjustment'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
