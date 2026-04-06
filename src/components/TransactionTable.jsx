import React from 'react';
import { cardInfo } from '../constants.js';
import { fmtDate, fmtD } from '../utils.js';
import { maskCard } from '../settings.js';

export default function TransactionTable({
  data,
  sortKey,
  sortDir,
  searchQ,
  onSort,
  onSearch,
  settings,
}) {
  const sorted = [...data].sort((a, b) => {
    let va = a[sortKey], vb = b[sortKey];
    if (sortKey === 'date') { va = a.date.getTime(); vb = b.date.getTime(); }
    if (typeof va === 'string') return sortDir * va.localeCompare(vb);
    return sortDir * (va - vb);
  });

  const sortCols = ['date', 'merchant', 'category', 'amount'];

  return (
    <div className="section">
      <div className="section-header">
        <h2>
          Transactions{' '}
          <span style={{ fontSize: '12px', color: 'var(--muted)', fontWeight: 400 }}>
            ({sorted.length} shown)
          </span>
        </h2>
        <div className="tx-controls">
          <input
            type="text"
            className="tx-search"
            placeholder="Search merchant..."
            value={searchQ}
            onChange={e => onSearch(e.target.value)}
          />
        </div>
      </div>
      <div className="tx-table-wrap">
        <table>
          <thead>
            <tr>
              {['Date', 'Merchant', 'Category', 'Amount'].map((label, i) => {
                const key = sortCols[i];
                const isSorted = sortKey === key;
                return (
                  <th key={key} className={isSorted ? 'sorted' : ''} onClick={() => onSort(key)}>
                    {label} <span className="si">{isSorted ? (sortDir === 1 ? '↑' : '↓') : '↕'}</span>
                  </th>
                );
              })}
              <th>Card</th>
              <th>Type</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((t, i) => {
              const card = cardInfo(t.card);
              return (
                <tr key={i}>
                  <td style={{ color: 'var(--muted)', whiteSpace: 'nowrap' }}>{fmtDate(t.date)}</td>
                  <td style={{ fontWeight: 600, maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {t.merchant}
                  </td>
                  <td>
                    <span className="cat-badge">
                      <span className="cat-dot" style={{ background: t.color }} />
                      {t.category}
                    </span>
                  </td>
                  <td style={{ fontWeight: 700, color: t.color, fontVariantNumeric: 'tabular-nums' }}>
                    {fmtD(t.amount)}
                  </td>
                  <td>
                    <span
                      className="card-pill"
                      style={{
                        background: `${card.color}18`,
                        border: `1px solid ${card.color}35`,
                        color: card.color,
                      }}
                    >
                      ···{settings ? maskCard(t.card, settings) : t.card} {card.product}
                    </span>
                  </td>
                  <td>
                    {t.isStanding && <span className="standing-badge">RECURRING</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {sorted.length === 0 && (
          <div className="no-results">No transactions match your filters.</div>
        )}
      </div>
    </div>
  );
}
