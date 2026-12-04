import React, { useState } from 'react';
import api from '../api/axios';
import Modal from './Modal';

export function ConfigureStartingBalancesModal({ isOpen, onClose, onSaved, initialCashPaise = 0, initialOnlinePaise = 0 }) {
  const [cashRupees, setCashRupees] = useState((initialCashPaise / 100).toFixed(2));
  const [onlineRupees, setOnlineRupees] = useState((initialOnlinePaise / 100).toFixed(2));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const cash = parseFloat(cashRupees);
    const online = parseFloat(onlineRupees);
    if (Number.isNaN(cash) || Number.isNaN(online) || cash < 0 || online < 0) {
      setError('Starting balances must be zero or positive numbers.');
      return;
    }
    setSaving(true);
    try {
      const { data } = await api.put('/balances/starting', {
        startingCashPaise: Math.round(cash * 100),
        startingOnlinePaise: Math.round(online * 100),
      });
      onSaved(data);
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save starting balances.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title="Configure Starting Balances" onClose={onClose} maxWidth={440}>
      <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 16 }}>
        Set your baseline Cash in hand and Online/Bank balance. All transactions, transfers, and adjustments will update these live.
      </p>
      {error && <div className="ss-alert-error">{error}</div>}
      <form onSubmit={handleSubmit}>
        <div className="ss-form-group">
          <label className="ss-label">Starting Cash Balance (₹)</label>
          <input
            type="number"
            step="0.01"
            min="0"
            className="ss-input font-mono"
            value={cashRupees}
            onChange={(e) => setCashRupees(e.target.value)}
            required
          />
        </div>
        <div className="ss-form-group">
          <label className="ss-label">Starting Online / Bank Balance (₹)</label>
          <input
            type="number"
            step="0.01"
            min="0"
            className="ss-input font-mono"
            value={onlineRupees}
            onChange={(e) => setOnlineRupees(e.target.value)}
            required
          />
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 18 }}>
          <button type="button" className="ss-btn ss-btn-secondary" onClick={onClose}>Cancel</button>
          <button type="submit" className="ss-btn ss-btn-primary" disabled={saving}>
            {saving ? 'Saving…' : 'Save Balances'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
