import React, { useState, useEffect, useCallback } from 'react';
import api from '../api/axios';
import { formatPaiseToINR, formatDateHuman, toInputDate } from '../utils/format';
import { Badge } from '../components/Badge';
import { UiIcon } from '../components/UiIcon';
import Modal from '../components/Modal';

function avatarHue(name = '') {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return Math.abs(hash) % 360;
}

export default function PeoplePage() {
  const [people, setPeople] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isAddPersonOpen, setIsAddPersonOpen] = useState(false);
  const [selectedPerson, setSelectedPerson] = useState(null);
  const [records, setRecords] = useState([]);
  const [recordsLoading, setRecordsLoading] = useState(false);

  // Add Person Form
  const [personName, setPersonName] = useState('');
  const [personDir, setPersonDir] = useState('they_owe_me');
  const [savingPerson, setSavingPerson] = useState(false);

  // Add Record Form
  const [recName, setRecName] = useState('');
  const [recAmount, setRecAmount] = useState('');
  const [recDir, setRecDir] = useState('they_owe_me');
  const [recDate, setRecDate] = useState(toInputDate());
  const [recNotes, setRecNotes] = useState('');
  const [savingRecord, setSavingRecord] = useState(false);

  // Settle inline state
  const [settlingId, setSettlingId] = useState(null);
  const [settleAmount, setSettleAmount] = useState('');

  const loadPeople = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/people');
      setPeople(data);
    } catch (err) {
      console.error('Load people error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPeople();
  }, [loadPeople]);

  const openPersonDetail = async (person) => {
    setSelectedPerson(person);
    setRecDir(person.direction || 'they_owe_me');
    setRecordsLoading(true);
    try {
      const { data } = await api.get(`/people/${person._id}/records`);
      setRecords(data);
    } catch (err) {
      console.error('Load records error:', err);
    } finally {
      setRecordsLoading(false);
    }
  };

  const handleAddPerson = async (e) => {
    e.preventDefault();
    if (!personName.trim()) return;
    setSavingPerson(true);
    try {
      await api.post('/people', { name: personName.trim(), direction: personDir });
      setPersonName('');
      setIsAddPersonOpen(false);
      loadPeople();
    } finally {
      setSavingPerson(false);
    }
  };

  const handleAddRecord = async (e) => {
    e.preventDefault();
    const amt = parseFloat(recAmount);
    if (!recName.trim() || !amt || amt <= 0 || !selectedPerson) return;
    setSavingRecord(true);
    try {
      await api.post(`/people/${selectedPerson._id}/records`, {
        name: recName.trim(),
        amountPaise: Math.round(amt * 100),
        direction: recDir,
        recordDate: recDate,
        notes: recNotes,
      });
      setRecName('');
      setRecAmount('');
      setRecNotes('');
      await openPersonDetail(selectedPerson);
      await loadPeople();
    } finally {
      setSavingRecord(false);
    }
  };

  const handleSettle = async (record) => {
    const amt = parseFloat(settleAmount);
    if (!amt || amt <= 0) return;
    try {
      await api.post(`/people/records/${record._id}/settle`, {
        amountPaise: Math.round(amt * 100),
      });
      setSettlingId(null);
      setSettleAmount('');
      await openPersonDetail(selectedPerson);
      await loadPeople();
    } catch (err) {
      console.error('Settle failed:', err);
    }
  };

  const owedToMe = people.filter((p) => p.balancePaise > 0).reduce((s, p) => s + p.balancePaise, 0);
  const iOwe = people.filter((p) => p.balancePaise < 0).reduce((s, p) => s + Math.abs(p.balancePaise), 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700, letterSpacing: '-0.02em' }}>People &amp; Balances</h1>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
            Track money lent, borrowed, and partial settlements
          </p>
        </div>
        <button type="button" className="ss-btn ss-btn-primary" onClick={() => setIsAddPersonOpen(true)}>
          + Add Person
        </button>
      </div>

      {/* Summary */}
      <div className="ss-grid-2">
        <div className="ss-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)' }}>Owed to You</span>
            <Badge variant="income" dot>Receivable</Badge>
          </div>
          <div className="font-mono" style={{ fontSize: 24, fontWeight: 700, color: 'var(--income-fg)' }}>
            +{formatPaiseToINR(owedToMe)}
          </div>
        </div>
        <div className="ss-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)' }}>You Owe</span>
            <Badge variant="expense" dot>Payable</Badge>
          </div>
          <div className="font-mono" style={{ fontSize: 24, fontWeight: 700, color: 'var(--expense-fg)' }}>
            −{formatPaiseToINR(iOwe)}
          </div>
        </div>
      </div>

      {/* People Grid */}
      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '48px 0' }}>
          <div className="ss-spinner" />
        </div>
      ) : people.length === 0 ? (
        <div className="ss-card" style={{ textAlign: 'center', padding: '48px 20px' }}>
          <UiIcon name="users" size={48} style={{ marginBottom: 8, color: 'var(--text-secondary)' }} />
          <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>No contacts added yet</div>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 16 }}>
            Add friends, roommates, or family to keep track of shared expenses and IOUs.
          </p>
          <button type="button" className="ss-btn ss-btn-primary" onClick={() => setIsAddPersonOpen(true)}>
            + Add Your First Person
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 16 }}>
          {people.map((person) => {
            const hue = avatarHue(person.name);
            const bal = person.balancePaise || 0;
            return (
              <button
                key={person._id}
                type="button"
                className="ss-card"
                onClick={() => openPersonDetail(person)}
                style={{
                  textAlign: 'left',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  color: 'inherit',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                  <div
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: '50%',
                      background: `hsl(${hue}, 55%, 45%)`,
                      color: '#fff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 700,
                      fontSize: 16,
                      flexShrink: 0,
                    }}
                  >
                    {person.name.charAt(0).toUpperCase()}
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 14, fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {person.name}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                      {bal > 0 ? 'Owes you' : bal < 0 ? 'You owe' : 'Settled'}
                    </div>
                  </div>
                </div>
                <div
                  className="font-mono"
                  style={{
                    fontSize: 15,
                    fontWeight: 700,
                    color: bal > 0 ? 'var(--income-fg)' : bal < 0 ? 'var(--expense-fg)' : 'var(--text-muted)',
                  }}
                >
                  {bal > 0 ? '+' : bal < 0 ? '−' : ''}
                  {formatPaiseToINR(bal)}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Add Person Modal */}
      {isAddPersonOpen && (
        <Modal title="Add Person" onClose={() => setIsAddPersonOpen(false)} maxWidth={420}>
          <form onSubmit={handleAddPerson}>
            <div className="ss-form-group">
              <label className="ss-label">Name</label>
              <input
                className="ss-input"
                placeholder="e.g., Rahul Sharma"
                value={personName}
                onChange={(e) => setPersonName(e.target.value)}
                required
                autoFocus
              />
            </div>
            <div className="ss-form-group">
              <label className="ss-label">Default Direction</label>
              <select className="ss-select" value={personDir} onChange={(e) => setPersonDir(e.target.value)}>
                <option value="they_owe_me">They owe me</option>
                <option value="i_owe_them">I owe them</option>
              </select>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 18 }}>
              <button type="button" className="ss-btn ss-btn-secondary" onClick={() => setIsAddPersonOpen(false)}>Cancel</button>
              <button type="submit" className="ss-btn ss-btn-primary" disabled={savingPerson}>
                {savingPerson ? 'Adding…' : 'Add Person'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Person Detail & Records Modal */}
      {selectedPerson && (
        <Modal title={selectedPerson.name} onClose={() => setSelectedPerson(null)} maxWidth={620}>
          <form onSubmit={handleAddRecord} className="ss-card-subtle" style={{ marginBottom: 18 }}>
            <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 10 }}>Add New Record</div>
            <div className="ss-grid-2" style={{ gap: 10 }}>
              <input
                className="ss-input"
                placeholder="Item / Description"
                value={recName}
                onChange={(e) => setRecName(e.target.value)}
                required
              />
              <input
                type="number"
                step="0.01"
                min="0.01"
                className="ss-input font-mono"
                placeholder="Amount (₹)"
                value={recAmount}
                onChange={(e) => setRecAmount(e.target.value)}
                required
              />
              <select className="ss-select" value={recDir} onChange={(e) => setRecDir(e.target.value)}>
                <option value="they_owe_me">They owe me</option>
                <option value="i_owe_them">I owe them</option>
              </select>
              <input
                type="date"
                className="ss-input"
                value={recDate}
                onChange={(e) => setRecDate(e.target.value)}
              />
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
              <input
                className="ss-input"
                placeholder="Notes (optional)"
                value={recNotes}
                onChange={(e) => setRecNotes(e.target.value)}
              />
              <button type="submit" className="ss-btn ss-btn-primary" disabled={savingRecord}>
                {savingRecord ? 'Saving…' : 'Add'}
              </button>
            </div>
          </form>

          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>Records &amp; Settlements</div>
          {recordsLoading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: 24 }}>
              <div className="ss-spinner" />
            </div>
          ) : records.length === 0 ? (
            <p style={{ fontSize: 13, color: 'var(--text-muted)', padding: '16px 0' }}>
              No records with {selectedPerson.name} yet.
            </p>
          ) : (
            <div className="ss-divide-list">
              {records.map((r) => (
                <div key={r._id} style={{ padding: '12px 0' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 600 }}>{r.name}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        {formatDateHuman(r.recordDate)} · {r.direction === 'they_owe_me' ? 'They owe you' : 'You owe'}
                        {r.notes ? ` · ${r.notes}` : ''}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div
                        className="font-mono"
                        style={{
                          fontSize: 14,
                          fontWeight: 700,
                          color: r.direction === 'they_owe_me' ? 'var(--income-fg)' : 'var(--expense-fg)',
                        }}
                      >
                        {formatPaiseToINR(r.remainingPaise)}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        of {formatPaiseToINR(r.amountPaise)}
                      </div>
                    </div>
                  </div>

                  {r.remainingPaise > 0 ? (
                    settlingId === r._id ? (
                      <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                        <input
                          type="number"
                          step="0.01"
                          min="0.01"
                          max={(r.remainingPaise / 100).toFixed(2)}
                          className="ss-input font-mono"
                          placeholder={`Max ${(r.remainingPaise / 100).toFixed(2)}`}
                          value={settleAmount}
                          onChange={(e) => setSettleAmount(e.target.value)}
                        />
                        <button type="button" className="ss-btn ss-btn-primary ss-btn-sm" onClick={() => handleSettle(r)}>
                          Settle
                        </button>
                        <button type="button" className="ss-btn ss-btn-subtle ss-btn-sm" onClick={() => setSettlingId(null)}>
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <div style={{ marginTop: 6 }}>
                        <button
                          type="button"
                          className="ss-btn ss-btn-secondary ss-btn-sm"
                          onClick={() => {
                            setSettlingId(r._id);
                            setSettleAmount((r.remainingPaise / 100).toFixed(2));
                          }}
                        >
                          Record Settlement
                        </button>
                      </div>
                    )
                  ) : (
                    <div style={{ marginTop: 4 }}>
                      <Badge variant="income" size="xs">Fully Settled</Badge>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}
