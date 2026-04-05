import React, { useState, useMemo } from 'react';
import { fmt, monthKey, monthLabel } from '../utils.js';
import { catInfo } from '../constants.js';
import RecurringPanel from './RecurringPanel.jsx';
import ManualEntryForm from './ManualEntryForm.jsx';

export default function MonthManager({ allTx, onAdd }) {
  // Available months sorted descending (latest first)
  const availableMonths = useMemo(() => {
    const keys = [...new Set(allTx.map(t => monthKey(t.date)))].sort();
    return keys.reverse();
  }, [allTx]);

  const defaultMonth = useMemo(() => {
    if (availableMonths.length) return availableMonths[0];
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  }, [availableMonths]);

  const [managedMonth, setManagedMonth] = useState(null);
  const [prefill, setPrefill] = useState(null);

  const currentMonth = managedMonth || defaultMonth;

  // Previous month key
  const prevMonth = useMemo(() => {
    const [y, m] = currentMonth.split('-').map(Number);
    const d = new Date(y, m - 2, 1); // one month back
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  }, [currentMonth]);

  const thisMonthTx = useMemo(
    () => allTx.filter(t => monthKey(t.date) === currentMonth),
    [allTx, currentMonth]
  );

  const prevMonthTx = useMemo(
    () => allTx.filter(t => monthKey(t.date) === prevMonth),
    [allTx, prevMonth]
  );

  const thisTotal = thisMonthTx.reduce((s, t) => s + t.amount, 0);
  const prevTotal = prevMonthTx.reduce((s, t) => s + t.amount, 0);
  const delta = thisTotal - prevTotal;
  const deltaPct = prevTotal ? ((delta / prevTotal) * 100) : null;

  // Recurring merchants
  const recurringMerchants = useMemo(() => {
    const map = {};
    allTx.filter(t => t.isStanding).forEach(t => {
      if (!map[t.merchant]) {
        map[t.merchant] = { merchant: t.merchant, categoryHeb: t.categoryHeb, card: t.card, amounts: [] };
      }
      map[t.merchant].amounts.push(t.amount);
    });
    return Object.values(map).map(m => ({
      ...m,
      typicalAmount: m.amounts.reduce((a, b) => a + b, 0) / m.amounts.length,
    }));
  }, [allTx]);

  const confirmedRecurring = recurringMerchants.filter(r =>
    thisMonthTx.some(t => t.merchant === r.merchant)
  );
  const missingRecurring = recurringMerchants.filter(r =>
    !thisMonthTx.some(t => t.merchant === r.merchant)
  );

  const missingTotal = missingRecurring.reduce((s, r) => s + r.typicalAmount, 0);
  const projectedTotal = thisTotal + missingTotal;

  // Category comparison
  const catComparison = useMemo(() => {
    const thisMap = {}, prevMap = {};
    thisMonthTx.forEach(t => { thisMap[t.categoryHeb] = (thisMap[t.categoryHeb] || 0) + t.amount; });
    prevMonthTx.forEach(t => { prevMap[t.categoryHeb] = (prevMap[t.categoryHeb] || 0) + t.amount; });
    const allCats = [...new Set([...Object.keys(thisMap), ...Object.keys(prevMap)])];
    return allCats.map(k => ({
      key: k,
      this: thisMap[k] || 0,
      prev: prevMap[k] || 0,
      delta: (thisMap[k] || 0) - (prevMap[k] || 0),
    })).sort((a, b) => b.this - a.this);
  }, [thisMonthTx, prevMonthTx]);

  function handleAdd(tx) {
    onAdd(tx);
  }

  return (
    <div className="manager-grid">
      {/* ── Panel 1: Month Insights ── */}
      <div className="manager-card insights-card">
        <div className="manager-card-header">
          <div className="manager-card-title">Month Insights</div>
          <select
            className="month-select"
            value={currentMonth}
            onChange={e => setManagedMonth(e.target.value)}
          >
            {availableMonths.length === 0 && (
              <option value={defaultMonth}>{monthLabel(defaultMonth)}</option>
            )}
            {availableMonths.map(mk => (
              <option key={mk} value={mk}>{monthLabel(mk)}</option>
            ))}
          </select>
        </div>

        {/* Stat row */}
        <div className="insights-stat-row">
          <div className="insights-stat-card">
            <div className="insights-stat-label">This Month</div>
            <div className="insights-stat-value">{fmt(thisTotal)}</div>
          </div>

          <div className="insights-stat-card">
            <div className="insights-stat-label">vs Last Month</div>
            <div className="insights-stat-value">
              <span style={{ color: delta > 0 ? '#f87171' : delta < 0 ? '#2dc653' : '#e8eaf6' }}>
                {delta > 0 ? '↑' : delta < 0 ? '↓' : ''}
                {fmt(Math.abs(delta))}
              </span>
              {deltaPct !== null && (
                <span
                  className="delta-badge"
                  style={{
                    color: delta > 0 ? '#f87171' : '#2dc653',
                    background: delta > 0 ? 'rgba(248,113,113,.12)' : 'rgba(45,198,83,.12)',
                    border: `1px solid ${delta > 0 ? 'rgba(248,113,113,.25)' : 'rgba(45,198,83,.25)'}`,
                  }}
                >
                  {Math.abs(deltaPct).toFixed(1)}%
                </span>
              )}
            </div>
          </div>

          <div className="insights-stat-card">
            <div className="insights-stat-label">Recurring</div>
            <div className="insights-stat-value">
              <span style={{ color: '#2dc653' }}>{confirmedRecurring.length}</span>
              <span style={{ color: '#7a85a3', fontWeight: 400, fontSize: 14 }}>
                /{recurringMerchants.length}
              </span>
            </div>
            {missingRecurring.length > 0 && (
              <div className="insights-stat-sub" style={{ color: '#fb923c' }}>
                {fmt(missingTotal)} missing
              </div>
            )}
          </div>

          <div className="insights-stat-card">
            <div className="insights-stat-label">Projected Total</div>
            <div className="insights-stat-value" style={{ color: '#a5b4fc' }}>
              {fmt(projectedTotal)}
            </div>
            {missingTotal > 0 && (
              <div className="insights-stat-sub">incl. {fmt(missingTotal)} recurring</div>
            )}
          </div>
        </div>

        {/* Category comparison table */}
        {catComparison.length > 0 && (
          <div className="insights-table-wrap">
            <table className="insights-table">
              <thead>
                <tr>
                  <th>Category</th>
                  <th className="num-col">This Month</th>
                  <th className="num-col">Last Month</th>
                  <th className="num-col">Change</th>
                </tr>
              </thead>
              <tbody>
                {catComparison.map(row => {
                  const info = catInfo(row.key);
                  const pct = row.prev ? ((row.delta / row.prev) * 100) : null;
                  const up = row.delta > 0;
                  return (
                    <tr key={row.key} className="insights-table-row">
                      <td>
                        <div className="cat-row">
                          <span className="cat-dot" style={{ background: info.color }} />
                          <span className="cat-name">{info.en}</span>
                        </div>
                      </td>
                      <td className="num-col">{row.this ? fmt(row.this) : '—'}</td>
                      <td className="num-col muted-col">{row.prev ? fmt(row.prev) : '—'}</td>
                      <td className="num-col">
                        {row.delta !== 0 ? (
                          <span
                            className="delta-badge"
                            style={{
                              color: up ? '#f87171' : '#2dc653',
                              background: up ? 'rgba(248,113,113,.12)' : 'rgba(45,198,83,.12)',
                              border: `1px solid ${up ? 'rgba(248,113,113,.25)' : 'rgba(45,198,83,.25)'}`,
                            }}
                          >
                            {up ? '↑' : '↓'}
                            {pct !== null ? ` ${Math.abs(pct).toFixed(0)}%` : fmt(Math.abs(row.delta))}
                          </span>
                        ) : (
                          <span style={{ color: '#7a85a3' }}>—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── Panel 2: Recurring Status ── */}
      <RecurringPanel
        allTx={allTx}
        thisMonthTx={thisMonthTx}
        onFill={setPrefill}
      />

      {/* ── Panel 3: Manual Entry Form ── */}
      <ManualEntryForm
        allTx={allTx}
        prefill={prefill}
        onAdd={handleAdd}
        onClearPrefill={() => setPrefill(null)}
      />
    </div>
  );
}
