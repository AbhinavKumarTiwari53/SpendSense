import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import Modal from './Modal';
import { parseCsvStatement, formatPaiseToINR } from '../utils/format';

export function StatementImportModal({ isOpen, onClose, onImported }) {
  const [rows, setRows] = useState([]);
  const [categories, setCategories] = useState([]);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    api.get('/categories').then(({ data }) => setCategories(data)).catch(() => {});
  }, [isOpen]);

  if (!isOpen) return null;

  const handleFile = async (e) => {
    setError('');
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const parsed = parseCsvStatement(text);
    if (parsed.length === 0) {
      setError('Could not detect transactions. Ensure your CSV has Date, Description, and Amount (or Debit/Credit) columns.');
      return;
    }
    setRows(parsed);
  };

  const handleImport = async () => {
    const selected = rows.filter((r) => r.selected);
    if (selected.length === 0) return;
    setImporting(true);
    setError('');
    try {
      const { data } = await api.post('/transactions/bulk', { items: selected });
      onImported(data.importedCount);
      setRows([]);
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || 'Import failed.');
    } finally {
      setImporting(false);
    }
  };

  return (
    <Modal title="Import Bank Statement (CSV)" onClose={onClose} maxWidth={720}>
      {error && <div className="ss-alert-error">{error}</div>}

      <div className="ss-card-subtle" style={{ marginBottom: 16 }}>
        <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 10 }}>
          Upload a CSV bank statement with columns like <code>Date, Description, Debit, Credit</code> or <code>Date, Description, Amount, Type</code>. UPI payments are detected automatically.
        </p>
        <input type="file" accept=".csv,text/csv" onChange={handleFile} style={{ fontSize: 12 }} />
      </div>

      {rows.length > 0 && (
        <>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <span style={{ fontSize: 12, fontWeight: 600 }}>
              Previewing {rows.filter((r) => r.selected).length} of {rows.length} transactions
            </span>
            <button
              type="button"
              className="ss-btn ss-btn-secondary ss-btn-sm"
              onClick={() => setRows((rs) => rs.map((r) => ({ ...r, selected: !rs.every((x) => x.selected) })))}
            >
              Toggle All
            </button>
          </div>

          <div style={{ maxHeight: 320, overflowY: 'auto', border: '1px solid var(--border-hairline)', borderRadius: 8 }}>
            {rows.map((row, idx) => (
              <div
                key={row.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '8px 12px',
                  borderBottom: '1px solid var(--border-hairline)',
                  fontSize: 12,
                  opacity: row.selected ? 1 : 0.45,
                }}
              >
                <input
                  type="checkbox"
                  checked={row.selected}
                  onChange={() => setRows((rs) => rs.map((r, i) => (i === idx ? { ...r, selected: !r.selected } : r)))}
                />
                <span className="font-mono" style={{ fontSize: 11, color: 'var(--text-muted)', width: 84, flexShrink: 0 }}>
                  {row.transactionDate}
                </span>
                <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {row.description}
                </span>
                <select
                  className="ss-select"
                  style={{ width: 130, padding: '4px 6px', fontSize: 11 }}
                  value={row.categoryId || ''}
                  onChange={(e) => setRows((rs) => rs.map((r, i) => (i === idx ? { ...r, categoryId: e.target.value } : r)))}
                >
                  <option value="">Auto category</option>
                  {categories.filter((c) => c.type === row.type).map((c) => (
                    <option key={c._id} value={c._id}>{c.name}</option>
                  ))}
                </select>
                <span
                  className="font-mono"
                  style={{
                    fontWeight: 700,
                    color: row.type === 'income' ? 'var(--income-fg)' : 'var(--expense-fg)',
                    width: 90,
                    textAlign: 'right',
                    flexShrink: 0,
                  }}
                >
                  {row.type === 'income' ? '+' : '-'}{formatPaiseToINR(row.amountPaise)}
                </span>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 16 }}>
            <button type="button" className="ss-btn ss-btn-secondary" onClick={onClose}>Cancel</button>
            <button type="button" className="ss-btn ss-btn-primary" disabled={importing} onClick={handleImport}>
              {importing ? 'Importing…' : `Import ${rows.filter((r) => r.selected).length} Transactions`}
            </button>
          </div>
        </>
      )}
    </Modal>
  );
}
