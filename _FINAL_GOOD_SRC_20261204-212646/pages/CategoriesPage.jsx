import React, { useState, useEffect, useCallback } from 'react';
import api from '../api/axios';
import { Badge } from '../components/Badge';
import Modal from '../components/Modal';
import { CategoryIcon, UiIcon } from '../components/UiIcon';

const CATEGORY_ICON_PRESETS = [
  { value: '\u{1F37D}\uFE0F', name: 'utensils' },
  { value: '\u{1F697}', name: 'car' },
  { value: '\u{1F3E0}', name: 'home' },
  { value: '\u{1F4A1}', name: 'lightbulb' },
  { value: '\u{1F3E5}', name: 'heartPulse' },
  { value: '\u{1F3AC}', name: 'film' },
  { value: '\u{1F6CD}\uFE0F', name: 'shoppingBag' },
  { value: '\u{1F4DA}', name: 'bookOpen' },
  { value: '\u{1F486}', name: 'users' },
  { value: '\u2708\uFE0F', name: 'plane' },
  { value: '\u{1F4B8}', name: 'wallet' },
  { value: '\u{1F4BC}', name: 'briefcase' },
  { value: '\u{1F4BB}', name: 'laptop' },
  { value: '\u{1F4C8}', name: 'chartLine' },
  { value: '\u{1F4B0}', name: 'wallet' },
  { value: '\u{1F381}', name: 'gift' },
  { value: '\u{1F3CB}\uFE0F', name: 'activity' },
  { value: '\u{1F43E}', name: 'paw' },
  { value: '\u2615', name: 'coffee' },
  { value: '\u{1F9FE}', name: 'receipt' },
];
const COLOR_PRESETS = ['#f97316', '#3b82f6', '#8b5cf6', '#eab308', '#ef4444', '#ec4899', '#06b6d4', '#10b981', '#14b8a6', '#6366f1', '#22c55e', '#64748b'];

export default function CategoriesPage({ onBack }) {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState(null);
  const [form, setForm] = useState({ name: '', type: 'expense', icon: '\u{1F4B8}', color: '#6366f1' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const loadCategories = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/categories');
      setCategories(data);
    } catch (err) {
      console.error('Load categories failed:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const openAdd = () => {
    setEditingCat(null);
    setForm({ name: '', type: 'expense', icon: '\u{1F4B8}', color: '#6366f1' });
    setError('');
    setIsModalOpen(true);
  };

  const openEdit = (cat) => {
    setEditingCat(cat);
    setForm({ name: cat.name, type: cat.type, icon: cat.icon || '\u{1F4B8}', color: cat.color || '#6366f1' });
    setError('');
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSaving(true);
    setError('');
    try {
      if (editingCat) {
        await api.patch(`/categories/${editingCat._id}`, form);
      } else {
        await api.post('/categories', form);
      }
      setIsModalOpen(false);
      loadCategories();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save category.');
    } finally {
      setSaving(false);
    }
  };

  const handleArchive = async (id) => {
    try {
      await api.delete(`/categories/${id}`);
      loadCategories();
    } catch (err) {
      console.error('Archive failed:', err);
    }
  };

  const expenseCats = categories.filter((c) => c.type === 'expense');
  const incomeCats = categories.filter((c) => c.type === 'income');

  const renderSection = (title, list, badgeVariant) => (
    <section className="ss-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700 }}>{title}</h2>
        <Badge variant={badgeVariant}>{list.length}</Badge>
      </div>
      <div className="ss-divide-list">
        {list.map((cat) => (
          <div key={cat._id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 0', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 8,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: `${cat.color || '#64748b'}22`,
                  border: `1px solid ${cat.color || '#64748b'}44`,
                  color: 'var(--text-secondary)',
                }}
              >
                  <CategoryIcon value={cat.icon} size={16} />
              </span>
              <span style={{ fontSize: 14, fontWeight: 600 }}>{cat.name}</span>
              {cat.isDefault && <Badge variant="neutral" size="xs">Default</Badge>}
            </div>
            {!cat.isDefault && (
              <div style={{ display: 'flex', gap: 6 }}>
                <button type="button" className="ss-btn ss-btn-subtle ss-btn-sm" onClick={() => openEdit(cat)}>Edit</button>
                <button type="button" className="ss-btn ss-btn-subtle ss-btn-sm" style={{ color: 'var(--expense-fg)' }} onClick={() => handleArchive(cat._id)}>
                  Archive
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {onBack && (
            <button type="button" className="ss-btn ss-btn-secondary ss-btn-sm" onClick={onBack}>
              ← Settings
            </button>
          )}
          <div>
            <h1 style={{ fontSize: 22, fontWeight: 700, letterSpacing: '-0.02em' }}>Categories Manager</h1>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Organize income &amp; expense classifications</p>
          </div>
        </div>
        <button type="button" className="ss-btn ss-btn-primary" onClick={openAdd}>
          + New Category
        </button>
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '48px 0' }}>
          <div className="ss-spinner" />
        </div>
      ) : (
        <div className="ss-grid-dashboard">
          {renderSection('Expense Categories', expenseCats, 'expense')}
          {renderSection('Income Categories', incomeCats, 'income')}
        </div>
      )}

      {isModalOpen && (
        <Modal title={editingCat ? 'Edit Category' : 'New Category'} onClose={() => setIsModalOpen(false)} maxWidth={460}>
          {error && <div className="ss-alert-error">{error}</div>}
          <form onSubmit={handleSubmit}>
            <div className="ss-grid-2" style={{ gap: 12 }}>
              <div className="ss-form-group">
                <label className="ss-label">Category Name</label>
                <input
                  className="ss-input"
                  placeholder="e.g., Subscriptions"
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  required
                  autoFocus
                />
              </div>
              <div className="ss-form-group">
                <label className="ss-label">Type</label>
                <select
                  className="ss-select"
                  value={form.type}
                  disabled={Boolean(editingCat)}
                  onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}
                >
                  <option value="expense">Expense</option>
                  <option value="income">Income</option>
                </select>
              </div>
            </div>

            <div className="ss-form-group">
              <label className="ss-label">Icon</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {CATEGORY_ICON_PRESETS.map(({ value, name }) => (
                  <button
                    key={value}
                    type="button"
                    aria-label={`Select ${name} icon`}
                    aria-pressed={form.icon === value}
                    onClick={() => setForm((f) => ({ ...f, icon: value }))}
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 6,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      border: form.icon === value ? '2px solid var(--action-primary-bg)' : '1px solid var(--border-subtle)',
                      background: form.icon === value ? 'var(--bg-surface-subtle)' : 'var(--bg-canvas)',
                      cursor: 'pointer',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <UiIcon name={name} size={16} />
                  </button>
                ))}
              </div>
            </div>

            <div className="ss-form-group">
              <label className="ss-label">Color</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {COLOR_PRESETS.map((col) => (
                  <button
                    key={col}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, color: col }))}
                    style={{
                      width: 26,
                      height: 26,
                      borderRadius: '50%',
                      background: col,
                      border: form.color === col ? '3px solid var(--text-primary)' : '2px solid transparent',
                      cursor: 'pointer',
                    }}
                  />
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 18 }}>
              <button type="button" className="ss-btn ss-btn-secondary" onClick={() => setIsModalOpen(false)}>Cancel</button>
              <button type="submit" className="ss-btn ss-btn-primary" disabled={saving}>
                {saving ? 'Saving…' : editingCat ? 'Save Changes' : 'Create Category'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
