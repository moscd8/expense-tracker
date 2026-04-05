import React from 'react';
import { catInfo } from '../constants.js';

export default function FiltersBar({
  allTx,
  activeCat,
  onFilterCat,
  dateFrom,
  dateTo,
  onDateFromChange,
  onDateToChange,
}) {
  const cats = [...new Set(allTx.map(t => t.categoryHeb))];

  return (
    <div className="filters-bar">
      <span className="filter-label">Category:</span>
      <button
        className={`filter-btn${activeCat === 'all' ? ' active' : ''}`}
        data-cat="all"
        onClick={() => onFilterCat('all')}
      >
        All
      </button>
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        {cats.map(c => (
          <button
            key={c}
            className={`filter-btn${activeCat === c ? ' active' : ''}`}
            data-cat={c}
            onClick={() => onFilterCat(c)}
          >
            {catInfo(c).en}
          </button>
        ))}
      </div>
      <div className="date-range">
        <span className="date-sep" style={{ color: 'var(--muted)', fontSize: '11px' }}>From</span>
        <input
          type="date"
          className="date-input"
          value={dateFrom}
          onChange={e => onDateFromChange(e.target.value)}
        />
        <span className="date-sep">→</span>
        <input
          type="date"
          className="date-input"
          value={dateTo}
          onChange={e => onDateToChange(e.target.value)}
        />
      </div>
    </div>
  );
}
