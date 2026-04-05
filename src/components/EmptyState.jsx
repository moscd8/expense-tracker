import React from 'react';

export default function EmptyState({ onLoad }) {
  return (
    <div className="empty-state">
      <svg width="56" height="56" fill="none" stroke="#7c6aff" strokeWidth="1.5" viewBox="0 0 24 24">
        <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12" />
      </svg>
      <div style={{ textAlign: 'center' }}>
        <div className="empty-state-title">No data loaded yet</div>
        <div className="empty-state-desc">
          Load your Max credit card CSV statements to get started.<br />
          Your data will be saved in the browser and persist across refreshes.
        </div>
      </div>
      <button className="empty-state-btn" onClick={onLoad}>
        Load Statement
      </button>
    </div>
  );
}
