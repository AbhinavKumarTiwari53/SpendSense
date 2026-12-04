import React, { useState } from 'react';
import api from '../api/axios';
import Modal from './Modal';

export function BalanceTransferModal({ isOpen, onClose, onSaved }) {
  const [fromAccount, setFromAccount] = useState('online');
  const [amountRupees, setAmountRupees] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const toAccount = fromAccount === 'online' ? 'cash' : 'online';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const amt = parseFloat(amountRupees);
    if (!amt || amt <= 0) {
      setError('Enter a valid positive amount.');
      return;
    }
    setSaving(true);
    try {
      const { data } = await api.post('/balances/transfers', {
        fromAccount,
        toAccount,
        amountPaise: Math.round(amt * 100),
        notes,
      });
      onSaved(data);
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to record transfer.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title="Transfer Between Accounts" onClose={onClose} maxWidth={440}>
      <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 16 }}>
        Record an ATM withdrawal or cash deposit. Total available balance stays unchanged.
      </p>
      {error && <div className="ss-alert-error">{error}</div>}
      <form onSubmit={handleSubmit}>
        <div className="ss-form-group">
          <label className="ss-label">Transfer Direction</label>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <button
              type="button"
              onClick={() => setFromAccount('online')}
              className={`ss-btn ${fromAccount === 'online' ? 'ss-btn-primary' : 'ss-btn-secondary'}`}
            >
              Online → Cash
            </button>
            <button
              type="button"
              onClick={() => setFromAccount('cash')}
              className={`ss-btn ${fromAccount === 'cash' ? 'ss-btn-primary' : 'ss-btn-secondary'}`}
            >
              Cash → Online
            </button>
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
          <label className="ss-label">Notes (Optional)</label>
          <input
            className="ss-input"
            placeholder="e.g., ATM withdrawal, Cash deposit"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 18 }}>
          <button type="button" className="ss-btn ss-btn-secondary" onClick={onClose}>Cancel</button>
          <button type="submit" className="ss-btn ss-btn-primary" disabled={saving}>
            {saving ? 'Recording…' : 'Record Transfer'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
