import React, { useState, useEffect, useCallback } from 'react';
import api from '../api/axios';
import { formatPaiseToINR } from '../utils/format';
import { Badge } from '../components/Badge';
import Modal from '../components/Modal';
import { UiIcon } from '../components/UiIcon';

const DOC_TYPES = [
  { id: 'form16', label: 'Form 16' },
  { id: 'ais', label: 'AIS' },
  { id: '26as', label: 'Form 26AS' },
  { id: 'bank_statement', label: 'Bank Statement' },
  { id: 'investment', label: 'Investment Proof' },
  { id: 'insurance', label: 'Insurance' },
  { id: 'rent_receipt', label: 'Rent Receipt' },
  { id: 'other', label: 'Other' },
];

const STATUS_BADGE = {
  pending: 'warning',
  verified: 'essential',
  filed: 'income',
};

function computeOldRegimeTax(taxable) {
  if (taxable <= 500000) return 0; // 87A rebate
  let tax = 0;
  if (taxable > 1000000) {
    tax += (taxable - 1000000) * 0.3;
    tax += 500000 * 0.2;
    tax += 250000 * 0.05;
  } else if (taxable > 500000) {
    tax += (taxable - 500000) * 0.2;
    tax += 250000 * 0.05;
  }
  return Math.round(tax * 1.04);
}

function computeNewRegimeTax(taxable) {
  if (taxable <= 1200000) return 0; // FY 25-26 87A rebate up to 12L
  const slabs = [
    [400000, 0],
    [400000, 0.05],
    [400000, 0.1],
    [400000, 0.15],
    [400000, 0.2],
    [400000, 0.25],
    [Infinity, 0.3],
  ];
  let rem = taxable;
  let tax = 0;
  for (const [band, rate] of slabs) {
    const slice = Math.min(rem, band);
    tax += slice * rate;
    rem -= slice;
    if (rem <= 0) break;
  }
  return Math.round(tax * 1.04);
}

export default function DocumentsTaxPage() {
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingDoc, setEditingDoc] = useState(null);
  const [form, setForm] = useState({
    title: '',
    docType: 'form16',
    financialYear: '2025-26',
    status: 'pending',
    amountRupees: '',
    notes: '',
  });
  const [saving, setSaving] = useState(false);

  // Tax Calculator State
  const [grossIncome, setGrossIncome] = useState('1500000');
  const [deductions80C, setDeductions80C] = useState('150000');
  const [hraAndOther, setHraAndOther] = useState('120000');

  const loadDocs = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/documents');
      setDocs(data);
    } catch (err) {
      console.error('Load docs error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDocs();
  }, [loadDocs]);

  const openAdd = () => {
    setEditingDoc(null);
    setForm({ title: '', docType: 'form16', financialYear: '2025-26', status: 'pending', amountRupees: '', notes: '' });
    setIsModalOpen(true);
  };

  const openEdit = (doc) => {
    setEditingDoc(doc);
    setForm({
      title: doc.title,
      docType: doc.docType || 'other',
      financialYear: doc.financialYear || '2025-26',
      status: doc.status || 'pending',
      amountRupees: doc.amountPaise ? (doc.amountPaise / 100).toFixed(2) : '',
      notes: doc.notes || '',
    });
    setIsModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        docType: form.docType,
        financialYear: form.financialYear,
        status: form.status,
        amountPaise: form.amountRupees ? Math.round(parseFloat(form.amountRupees) * 100) : 0,
        notes: form.notes,
      };
      if (editingDoc) {
        await api.patch(`/documents/${editingDoc._id}`, payload);
      } else {
        await api.post('/documents', payload);
      }
      setIsModalOpen(false);
      loadDocs();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    await api.delete(`/documents/${id}`);
    loadDocs();
  };

  // Tax calculations
  const gross = Math.max(0, Number(grossIncome) || 0);
  const oldTaxable = Math.max(0, gross - 50000 - Math.min(150000, Number(deductions80C) || 0) - (Number(hraAndOther) || 0));
  const newTaxable = Math.max(0, gross - 75000);
  const oldTax = computeOldRegimeTax(oldTaxable);
  const newTax = computeNewRegimeTax(newTaxable);
  const savings = Math.abs(oldTax - newTax);
  const betterRegime = newTax <= oldTax ? 'New Regime' : 'Old Regime';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700, letterSpacing: '-0.02em' }}>Documents &amp; Tax Centre</h1>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
            Track tax proofs, filing status, and compare Old vs. New tax regimes
          </p>
        </div>
        <button type="button" className="ss-btn ss-btn-primary" onClick={openAdd}>
          + Add Document
        </button>
      </div>

      {/* Documents Vault */}
      <section className="ss-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700 }}>Financial &amp; Tax Documents</h2>
          <Badge variant="neutral">{docs.length} item(s)</Badge>
        </div>

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '32px 0' }}>
            <div className="ss-spinner" />
          </div>
        ) : docs.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '32px 16px' }}>
            <UiIcon name="folder" size={28} style={{ marginBottom: 6, color: 'var(--text-secondary)' }} />
            <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 4 }}>No documents tracked yet</div>
            <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 14 }}>
              Log your Form 16, AIS, 80C investment proofs, or rent receipts for FY 2025-26.
            </p>
            <button type="button" className="ss-btn ss-btn-secondary ss-btn-sm" onClick={openAdd}>
              + Add First Document
            </button>
          </div>
        ) : (
          <div className="ss-divide-list">
            {docs.map((doc) => {
              const typeLabel = DOC_TYPES.find((t) => t.id === doc.docType)?.label || doc.docType;
              return (
                <div key={doc._id} style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '12px 0' }}>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 600 }}>{doc.title}</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
                      <Badge variant="neutral" size="xs">{typeLabel}</Badge>
                      <Badge variant="neutral" size="xs">FY {doc.financialYear}</Badge>
                      <Badge variant={STATUS_BADGE[doc.status] || 'neutral'} size="xs">
                        {doc.status}
                      </Badge>
                      {doc.notes && <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>· {doc.notes}</span>}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    {doc.amountPaise > 0 && (
                      <span className="font-mono" style={{ fontSize: 14, fontWeight: 700 }}>
                        {formatPaiseToINR(doc.amountPaise)}
                      </span>
                    )}
                    <button type="button" className="ss-btn ss-btn-subtle ss-btn-sm" onClick={() => openEdit(doc)}>Edit</button>
                    <button type="button" className="ss-btn ss-btn-subtle ss-btn-sm" style={{ color: 'var(--expense-fg)' }} onClick={() => handleDelete(doc._id)}>
                      ✕
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Tax Regime Comparison */}
      <section className="ss-card">
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 16 }}>
          <div>
            <h2 style={{ fontSize: 16, fontWeight: 700 }}>Tax Regime Comparison (FY 2025-26)</h2>
            <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
              Client-side estimator comparing Old Regime deductions against New Regime slabs
            </p>
          </div>
          <Badge variant="income" dot>
            {betterRegime} saves ₹{savings.toLocaleString('en-IN')}
          </Badge>
        </div>

        <div className="ss-grid-3" style={{ marginBottom: 18 }}>
          <div className="ss-form-group" style={{ marginBottom: 0 }}>
            <label className="ss-label">Gross Annual Income (₹)</label>
            <input
              type="number"
              className="ss-input font-mono"
              value={grossIncome}
              onChange={(e) => setGrossIncome(e.target.value)}
            />
          </div>
          <div className="ss-form-group" style={{ marginBottom: 0 }}>
            <label className="ss-label">80C Deductions (Max ₹1.5L)</label>
            <input
              type="number"
              className="ss-input font-mono"
              value={deductions80C}
              onChange={(e) => setDeductions80C(e.target.value)}
            />
          </div>
          <div className="ss-form-group" style={{ marginBottom: 0 }}>
            <label className="ss-label">HRA / 80D / Other (Old Regime)</label>
            <input
              type="number"
              className="ss-input font-mono"
              value={hraAndOther}
              onChange={(e) => setHraAndOther(e.target.value)}
            />
          </div>
        </div>

        <div className="ss-grid-2">
          <div className="ss-card-subtle">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <span style={{ fontSize: 13, fontWeight: 700 }}>New Tax Regime</span>
              {newTax <= oldTax && <Badge variant="income" size="xs">Recommended</Badge>}
            </div>
            <div className="font-mono" style={{ fontSize: 22, fontWeight: 700 }}>
              ₹{newTax.toLocaleString('en-IN')}
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
              Taxable after ₹75,000 Std. Deduction: ₹{newTaxable.toLocaleString('en-IN')}
            </div>
          </div>

          <div className="ss-card-subtle">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <span style={{ fontSize: 13, fontWeight: 700 }}>Old Tax Regime</span>
              {oldTax < newTax && <Badge variant="income" size="xs">Recommended</Badge>}
            </div>
            <div className="font-mono" style={{ fontSize: 22, fontWeight: 700 }}>
              ₹{oldTax.toLocaleString('en-IN')}
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
              Taxable after ₹50,000 Std. + Deductions: ₹{oldTaxable.toLocaleString('en-IN')}
            </div>
          </div>
        </div>
      </section>

      {isModalOpen && (
        <Modal title={editingDoc ? 'Edit Document' : 'Add Document'} onClose={() => setIsModalOpen(false)} maxWidth={480}>
          <form onSubmit={handleSave}>
            <div className="ss-form-group">
              <label className="ss-label">Document Title</label>
              <input
                className="ss-input"
                placeholder="e.g., Employer Form 16 Part A & B"
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                required
                autoFocus
              />
            </div>
            <div className="ss-grid-2" style={{ gap: 12 }}>
              <div className="ss-form-group">
                <label className="ss-label">Document Type</label>
                <select className="ss-select" value={form.docType} onChange={(e) => setForm((f) => ({ ...f, docType: e.target.value }))}>
                  {DOC_TYPES.map((t) => (
                    <option key={t.id} value={t.id}>{t.label}</option>
                  ))}
                </select>
              </div>
              <div className="ss-form-group">
                <label className="ss-label">Financial Year</label>
                <input
                  className="ss-input"
                  value={form.financialYear}
                  onChange={(e) => setForm((f) => ({ ...f, financialYear: e.target.value }))}
                />
              </div>
            </div>
            <div className="ss-grid-2" style={{ gap: 12 }}>
              <div className="ss-form-group">
                <label className="ss-label">Status</label>
                <select className="ss-select" value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}>
                  <option value="pending">Pending</option>
                  <option value="verified">Verified</option>
                  <option value="filed">Filed</option>
                </select>
              </div>
              <div className="ss-form-group">
                <label className="ss-label">Amount (₹, Optional)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  className="ss-input font-mono"
                  placeholder="0.00"
                  value={form.amountRupees}
                  onChange={(e) => setForm((f) => ({ ...f, amountRupees: e.target.value }))}
                />
              </div>
            </div>
            <div className="ss-form-group">
              <label className="ss-label">Notes</label>
              <input
                className="ss-input"
                placeholder="Optional reference number or notes"
                value={form.notes}
                onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 18 }}>
              <button type="button" className="ss-btn ss-btn-secondary" onClick={() => setIsModalOpen(false)}>Cancel</button>
              <button type="submit" className="ss-btn ss-btn-primary" disabled={saving}>
                {saving ? 'Saving…' : 'Save Document'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
