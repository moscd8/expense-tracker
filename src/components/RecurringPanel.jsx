import React, { useMemo } from 'react';
import { fmt, monthKey } from '../utils.js';
import { catInfo } from '../constants.js';

export default function RecurringPanel({ allTx, thisMonthTx, onFill }) {
  const recurringMerchants = useMemo(() => {
    const map = {};
    allTx.filter(t => t.isStanding).forEach(t => {
      if (!map[t.merchant]) {
        map[t.merchant] = {
          merchant: t.merchant,
          categoryHeb: t.categoryHeb,
          card: t.card,
          amounts: [],
        };
      }
      map[t.merchant].amounts.push(t.amount);
    });
    return Object.values(map).map(m => ({
      ...m,
      typicalAmount: m.amounts.reduce((a, b) => a + b, 0) / m.amounts.length,
    }));
  }, [allTx]);

  const confirmedMerchants = recurringMerchants.filter(r =>
    thisMonthTx.some(t => t.merchant === r.merchant)
  );
  const missingMerchants = recurringMerchants.filter(r =>
    !thisMonthTx.some(t => t.merchant === r.merchant)
  );

  if (recurringMerchants.length === 0) {
    return (
      <div className="manager-card">
        <div className="manager-card-title">Recurring Status</div>
        <div className="recurring-empty">
          No recurring merchants detected yet. Transactions marked as <em>הוראת קבע</em> will appear here.
        </div>
      </div>
    );
  }

  return (
    <div className="manager-card">
      <div className="manager-card-header">
        <div className="manager-card-title">Recurring Status</div>
        <div className="recurring-summary">
          <span className="confirmed-chip">{confirmedMerchants.length} confirmed</span>
          <span className="missing-chip">{missingMerchants.length} missing</span>
        </div>
      </div>

      <div className="recurring-list">
        {/* Missing first */}
        {missingMerchants.map(r => (
          <RecurringRow key={r.merchant} r={r} confirmed={false} onFill={onFill} />
        ))}
        {/* Then confirmed */}
        {confirmedMerchants.map(r => (
          <RecurringRow key={r.merchant} r={r} confirmed={true} onFill={onFill} />
        ))}
      </div>
    </div>
  );
}

function RecurringRow({ r, confirmed, onFill }) {
  const info = catInfo(r.categoryHeb);

  return (
    <div className={`recurring-row${confirmed ? ' recurring-row-confirmed' : ' recurring-row-missing'}`}>
      <div className="recurring-row-left">
        <span className="cat-dot" style={{ background: info.color }} />
        <div className="recurring-row-info">
          <span className="recurring-merchant">{r.merchant}</span>
          <span className="recurring-card">••••{r.card}</span>
        </div>
      </div>

      <div className="recurring-row-right">
        <span
          className="cat-badge"
          style={{ color: info.color, background: info.color + '1a', border: `1px solid ${info.color}30` }}
        >
          {info.en}
        </span>
        <span className="recurring-amount">{fmt(r.typicalAmount)}</span>
        {confirmed ? (
          <span className="confirmed-chip">
            <svg width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
              <polyline points="20 6 9 17 4 12" />
            </svg>
            Confirmed
          </span>
        ) : (
          <span className="missing-chip">
            <svg width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
              <line x1="12" y1="9" x2="12" y2="13" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
            Missing
          </span>
        )}
        {!confirmed && (
          <button
            className="recurring-add-btn"
            onClick={() => onFill({
              merchant: r.merchant,
              categoryHeb: r.categoryHeb,
              card: r.card,
              typicalAmount: r.typicalAmount,
            })}
          >
            + Add
          </button>
        )}
      </div>
    </div>
  );
}
