import React, { useRef } from 'react';
import { monthLabel } from '../utils.js';

export default function Header({
  subtitle,
  availableMonths,
  selectedMonth,
  onSelectMonth,
  onLoadFiles,
  onClear,
  onShare,
  hasData,
  mode,
  onModeChange,
}) {
  const fileInputRef = useRef(null);

  function handleFileChange(e) {
    if (e.target.files.length) {
      onLoadFiles(e.target.files);
      e.target.value = '';
    }
  }

  return (
    <div className="header">
      <div className="header-row1">
        <div>
          <h1>Expense Dashboard</h1>
          <div className="header-subtitle">{subtitle}</div>
        </div>
        <div className="header-actions">
          {hasData && (
            <button className="btn-share" onClick={onShare}>
              <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/>
                <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/>
                <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>
              </svg>
              Share
            </button>
          )}
          <button className="btn-load" onClick={() => fileInputRef.current.click()}>
            <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12" />
            </svg>
            Load Statement
          </button>
          {hasData && (
            <button className="btn-clear" onClick={onClear}>
              <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <polyline points="3 6 5 6 21 6" />
                <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6M10 11v6M14 11v6M9 6V4h6v2" />
              </svg>
              Clear All
            </button>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.xlsx,.xls"
            multiple
            style={{ display: 'none' }}
            onChange={handleFileChange}
          />
        </div>
      </div>
      {hasData && (
        <div className="mode-toggle">
          <button
            className={`mode-btn${mode === 'dashboard' ? ' mode-btn-active' : ''}`}
            onClick={() => onModeChange('dashboard')}
          >
            <svg width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <rect x="3" y="3" width="7" height="7" rx="1" />
              <rect x="14" y="3" width="7" height="7" rx="1" />
              <rect x="3" y="14" width="7" height="7" rx="1" />
              <rect x="14" y="14" width="7" height="7" rx="1" />
            </svg>
            Dashboard
          </button>
          <button
            className={`mode-btn${mode === 'manager' ? ' mode-btn-active' : ''}`}
            onClick={() => onModeChange('manager')}
          >
            <svg width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />
            </svg>
            Month Manager
          </button>
        </div>
      )}

      {mode === 'dashboard' && (
        <div className="month-tabs">
          <button
            className={`month-tab month-tab-all${!selectedMonth ? ' active' : ''}`}
            onClick={() => onSelectMonth(null)}
          >
            All Months
          </button>
          {availableMonths.map(mk => (
            <button
              key={mk}
              className={`month-tab${selectedMonth === mk ? ' active' : ''}`}
              onClick={() => onSelectMonth(mk)}
            >
              {monthLabel(mk)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
