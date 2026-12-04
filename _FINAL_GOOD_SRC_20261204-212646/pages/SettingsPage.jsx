import React, { useState } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { ThemeToggle } from '../components/ThemeToggle';
import { Badge } from '../components/Badge';
import { UiIcon } from '../components/UiIcon';

const SECTIONS = [
  { id: 'all', label: 'All' },
  { id: 'appearance', label: 'Appearance' },
  { id: 'account', label: 'Account' },
  { id: 'categories', label: 'Categories' },
  { id: 'data', label: 'Data & Export' },
];

export default function SettingsPage({ onOpenCategories, onShowToast }) {
  const { user, logout, updateUser } = useAuth();
  const [section, setSection] = useState('all');

  // Profile form
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [username, setUsername] = useState(user?.username || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileErr, setProfileErr] = useState('');

  // Password form
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingPass, setSavingPass] = useState(false);
  const [passErr, setPassErr] = useState('');

  // Export
  const [exporting, setExporting] = useState(false);

  const show = (id) => section === 'all' || section === id;

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileErr('');
    setSavingProfile(true);
    try {
      const payload = { displayName };
      if (username.trim()) payload.username = username.trim();
      const { data } = await api.patch('/auth/profile', payload);
      if (updateUser && data.user) updateUser(data.user);
      if (onShowToast) onShowToast('Profile updated.');
    } catch (err) {
      setProfileErr(err.response?.data?.error || 'Failed to update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPassErr('');
    if (newPassword.length < 8) {
      setPassErr('New password must be at least 8 characters.');
      return;
    }
    setSavingPass(true);
    try {
      await api.post('/auth/change-password', { currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      if (onShowToast) onShowToast('Password updated successfully.');
    } catch (err) {
      setPassErr(err.response?.data?.error || 'Failed to change password.');
    } finally {
      setSavingPass(false);
    }
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const { data } = await api.get('/auth/export');
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `spendersense-export-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      if (onShowToast) onShowToast('Ledger data exported as JSON.');
    } catch (err) {
      console.error('Export failed:', err);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Header */}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700, letterSpacing: '-0.02em' }}>Settings</h1>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
            Signed in as <span className="font-mono">{user?.email}</span>
          </p>
        </div>
        <button type="button" className="ss-btn ss-btn-danger ss-btn-sm" onClick={logout}>
          Sign Out
        </button>
      </div>

      {/* Section Filter Pills */}
      <div className="ss-pills">
        {SECTIONS.map((s) => (
          <button
            key={s.id}
            type="button"
            className={`ss-pill ${section === s.id ? 'active' : ''}`}
            onClick={() => setSection(s.id)}
          >
            {s.label}
          </button>
        ))}
      </div>

      {/* Appearance */}
      {show('appearance') && (
        <section className="ss-card">
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <div>
              <h2 style={{ fontSize: 16, fontWeight: 700 }}>Appearance</h2>
              <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                Switch between Warm Archival Paper (Light), Obsidian (Dark), or System default
              </p>
            </div>
            <ThemeToggle />
          </div>
        </section>
      )}

      {/* Categories Shortcut */}
      {show('categories') && (
        <section className="ss-card">
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <div>
              <h2 style={{ fontSize: 16, fontWeight: 700 }}>Categories</h2>
              <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                Manage custom income and expense categories, icons, and colors
              </p>
            </div>
            <button type="button" className="ss-btn ss-btn-secondary" onClick={onOpenCategories}>
              Manage Categories →
            </button>
          </div>
        </section>
      )}

      {/* Account */}
      {show('account') && (
        <section className="ss-card">
          <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>Account &amp; Security</h2>
          <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 18 }}>
            Update your display name, claim a username for fast sign-in, or rotate your password
          </p>

          <div className="ss-grid-2" style={{ gap: 24 }}>
            <form onSubmit={handleSaveProfile}>
              <h3 style={{ fontSize: 13, fontWeight: 700, marginBottom: 10 }}>Profile</h3>
              {profileErr && <div className="ss-alert-error">{profileErr}</div>}
              <div className="ss-form-group">
                <label className="ss-label">Display Name</label>
                <input
                  className="ss-input"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                />
              </div>
              <div className="ss-form-group">
                <label className="ss-label">Username (letters, numbers, _)</label>
                <input
                  className="ss-input font-mono"
                  placeholder="e.g., aditya_ledger"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                />
              </div>
              <button type="submit" className="ss-btn ss-btn-primary ss-btn-sm" disabled={savingProfile}>
                {savingProfile ? 'Saving…' : 'Save Profile'}
              </button>
            </form>

            <form onSubmit={handleChangePassword}>
              <h3 style={{ fontSize: 13, fontWeight: 700, marginBottom: 10 }}>Change Password</h3>
              {passErr && <div className="ss-alert-error">{passErr}</div>}
              <div className="ss-form-group">
                <label className="ss-label">Current Password</label>
                <input
                  type="password"
                  className="ss-input"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                />
              </div>
              <div className="ss-form-group">
                <label className="ss-label">New Password (min 8 chars)</label>
                <input
                  type="password"
                  className="ss-input"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />
              </div>
              <button type="submit" className="ss-btn ss-btn-secondary ss-btn-sm" disabled={savingPass}>
                {savingPass ? 'Updating…' : 'Update Password'}
              </button>
            </form>
          </div>
        </section>
      )}

      {/* Data & Export */}
      {show('data') && (
        <section className="ss-card">
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                <h2 style={{ fontSize: 16, fontWeight: 700 }}>Data &amp; Local MongoDB</h2>
                <Badge variant="income" dot>Self-Hosted</Badge>
              </div>
              <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                Download a complete JSON backup of your categories, transactions, people, and records
              </p>
            </div>
            <button type="button" className="ss-btn ss-btn-secondary" onClick={handleExport} disabled={exporting}>
              {exporting ? 'Exporting…' : <><UiIcon name="download" /> Export JSON Backup</>}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
