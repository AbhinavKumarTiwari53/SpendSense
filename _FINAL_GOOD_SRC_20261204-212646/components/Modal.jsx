import React from 'react';

export default function Modal({ title, onClose, children, maxWidth = 500 }) {
  return (
    <div className="ss-modal-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="ss-modal" style={{ maxWidth }}>
        <div className="ss-modal-header">
          <h2 className="ss-modal-title">{title}</h2>
          <button type="button" className="ss-modal-close" onClick={onClose} aria-label="Close">✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}
