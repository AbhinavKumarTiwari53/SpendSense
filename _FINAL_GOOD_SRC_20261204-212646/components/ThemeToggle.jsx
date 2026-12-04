import React, { useState, useEffect } from 'react';
import { UiIcon } from './UiIcon';

function applyTheme(theme) {
  const root = document.documentElement;
  if (theme === 'dark') {
    root.classList.add('dark');
    root.classList.remove('light');
    localStorage.setItem('ss_theme', 'dark');
  } else if (theme === 'light') {
    root.classList.add('light');
    root.classList.remove('dark');
    localStorage.setItem('ss_theme', 'light');
  } else {
    localStorage.removeItem('ss_theme');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    root.classList.toggle('dark', prefersDark);
    root.classList.toggle('light', !prefersDark);
  }
}

function isDarkTheme(theme) {
  return theme === 'dark' || (
    theme !== 'light' && window.matchMedia('(prefers-color-scheme: dark)').matches
  );
}

export function ThemeToggle() {
  const [theme, setTheme] = useState(() => localStorage.getItem('ss_theme') || 'system');

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  return (
    <div style={{ display: 'inline-flex', background: 'var(--bg-surface-subtle)', padding: 3, borderRadius: 8, border: '1px solid var(--border-hairline)', gap: 2 }}>
      {[
        { id: 'light', label: 'Light', icon: 'sun' },
        { id: 'dark', label: 'Dark', icon: 'moon' },
        { id: 'system', label: 'System', icon: 'laptop' },
      ].map((opt) => (
        <button
          key={opt.id}
          type="button"
          onClick={() => setTheme(opt.id)}
          style={{
            padding: '5px 10px',
            fontSize: 12,
            fontWeight: theme === opt.id ? 600 : 500,
            borderRadius: 6,
            border: 'none',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            background: theme === opt.id ? 'var(--bg-surface)' : 'transparent',
            color: theme === opt.id ? 'var(--text-primary)' : 'var(--text-secondary)',
            boxShadow: theme === opt.id ? 'var(--shadow-xs)' : 'none',
          }}
        >
          <><UiIcon name={opt.icon} size={14} /> {opt.label}</>
        </button>
      ))}
    </div>
  );
}

export function ThemeToggleButton() {
  const [theme, setTheme] = useState(() => localStorage.getItem('ss_theme') || 'system');
  const isDark = isDarkTheme(theme);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  return (
    <button
      type="button"
      className="ss-theme-toggle"
      aria-label={`Switch to ${isDark ? 'light' : 'dark'} theme`}
      title={`Switch to ${isDark ? 'light' : 'dark'} theme`}
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
      style={{
        width: 36,
        height: 36,
        flexShrink: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: '50%',
        background: 'transparent',
        border: '1px solid var(--border-hairline)',
        color: 'var(--text-primary)',
        cursor: 'pointer',
        transition: 'all 0.2s ease',
      }}
    >
      {isDark ? (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="5" />
          <line x1="12" y1="1" x2="12" y2="3" />
          <line x1="12" y1="21" x2="12" y2="23" />
          <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
          <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
          <line x1="1" y1="12" x2="3" y2="12" />
          <line x1="21" y1="12" x2="23" y2="12" />
          <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
          <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
        </svg>
      ) : (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
        </svg>
      )}
    </button>
  );
}
