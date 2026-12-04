import React from 'react';

const DOT_COLOR_MAP = {
  income: 'var(--income-dot)',
  expense: 'var(--expense-dot)',
  essential: 'var(--tag-essential-dot)',
  optional: 'var(--tag-optional-dot)',
  luxury: 'var(--tag-luxury-dot)',
  cash: 'var(--tag-cash-dot)',
  online: 'var(--tag-online-dot)',
  upi: 'var(--tag-upi-dot)',
};

export function Badge({ variant = 'neutral', size = 'sm', dot = false, children }) {
  return (
    <span className={`ss-badge ss-badge-${variant} ${size === 'xs' ? 'ss-badge-xs' : ''}`}>
      {dot && DOT_COLOR_MAP[variant] && (
        <span className="ss-badge-dot" style={{ backgroundColor: DOT_COLOR_MAP[variant] }} />
      )}
      {children}
    </span>
  );
}
